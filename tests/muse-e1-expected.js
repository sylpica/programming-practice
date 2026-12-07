/* 拡張フェーズ E1：対応化した項目の例題と CPython 3.12.3 実走の期待結果。
 * 生成元：実 CPython 3.12.3（Linux）での全件実走（2026-11-19）。 */
export const E1_EXPECTED = {
 "WindowsError": {
  "example": "raise WindowsError(\"x\")",
  "stdout": "",
  "exc": "NameError"
 },
 "abc.ABCMeta": {
  "example": "from abc import ABCMeta\nprint(ABCMeta)",
  "stdout": "<class 'abc.ABCMeta'>\n",
  "exc": null
 },
 "argparse.ArgumentDefaultsHelpFormatter": {
  "example": "import argparse\n# argparse.ArgumentDefaultsHelpFormatter の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "argparse.MetavarTypeHelpFormatter": {
  "example": "import argparse\n# argparse.MetavarTypeHelpFormatter の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "argparse.RawDescriptionHelpFormatter": {
  "example": "import argparse\n# argparse.RawDescriptionHelpFormatter の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "argparse.RawTextHelpFormatter": {
  "example": "import argparse\n# argparse.RawTextHelpFormatter の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "ast.AST._field_types": {
  "example": "import ast\nprint(ast.BinOp._field_types)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "ast.NodeVisitor": {
  "example": "import ast\nprint(ast.NodeVisitor)",
  "stdout": "<class 'ast.NodeVisitor'>\n",
  "exc": null
 },
 "ast.NodeTransformer": {
  "example": "import ast\nprint(ast.NodeTransformer)",
  "stdout": "<class 'ast.NodeTransformer'>\n",
  "exc": null
 },
 "bdb.Breakpoint.bplist": {
  "example": "import bdb\n# bdb.Breakpoint.bplist の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "code.InteractiveInterpreter": {
  "example": "import code\nprint(code.InteractiveInterpreter)",
  "stdout": "<class 'code.InteractiveInterpreter'>\n",
  "exc": null
 },
 "code.InteractiveConsole": {
  "example": "import code\nprint(code.InteractiveConsole)",
  "stdout": "<class 'code.InteractiveConsole'>\n",
  "exc": null
 },
 "codecs.backslashreplace_errors": {
  "example": "import codecs\ncodecs.backslashreplace_errors",
  "stdout": "",
  "exc": null
 },
 "codecs.ignore_errors": {
  "example": "import codecs\ncodecs.ignore_errors",
  "stdout": "",
  "exc": null
 },
 "codecs.namereplace_errors": {
  "example": "import codecs\ncodecs.namereplace_errors",
  "stdout": "",
  "exc": null
 },
 "codecs.replace_errors": {
  "example": "import codecs\ncodecs.replace_errors",
  "stdout": "",
  "exc": null
 },
 "codecs.strict_errors": {
  "example": "import codecs\ncodecs.strict_errors",
  "stdout": "",
  "exc": null
 },
 "codecs.xmlcharrefreplace_errors": {
  "example": "import codecs\ncodecs.xmlcharrefreplace_errors",
  "stdout": "",
  "exc": null
 },
 "codeop.Compile": {
  "example": "import codeop\nprint(codeop.Compile)",
  "stdout": "<class 'codeop.Compile'>\n",
  "exc": null
 },
 "codeop.CommandCompiler": {
  "example": "import codeop\nprint(codeop.CommandCompiler)",
  "stdout": "<class 'codeop.CommandCompiler'>\n",
  "exc": null
 },
 "configparser.ConfigParser.SECTCRE": {
  "example": "import configparser\nconfigparser.ConfigParser.SECTCRE",
  "stdout": "",
  "exc": null
 },
 "dataclasses.InitVar": {
  "example": "from dataclasses import InitVar\nprint(InitVar)",
  "stdout": "<class 'dataclasses.InitVar'>\n",
  "exc": null
 },
 "datetime.datetime.fromtimestamp": {
  "example": "import datetime\nprint(datetime.datetime.fromtimestamp(0, datetime.timezone.utc))",
  "stdout": "1970-01-01 00:00:00+00:00\n",
  "exc": null
 },
 "datetime.datetime.timestamp": {
  "example": "from datetime import datetime, timezone\nprint(datetime(1970, 1, 1, tzinfo=timezone.utc).timestamp())",
  "stdout": "0.0\n",
  "exc": null
 },
 "decimal.localcontext": {
  "example": "from decimal import localcontext, Context, getcontext\nm = localcontext(Context(prec=7))\nm.__enter__()\nprint(getcontext().prec)\nm.__exit__()\nprint(getcontext().prec)",
  "stdout": "7\n28\n",
  "exc": null
 },
 "doctest.DebugRunner": {
  "example": "import doctest\n# doctest.DebugRunner の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "doctest.DocTestFinder": {
  "example": "import doctest\n# doctest.DocTestFinder の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "doctest.DocTestRunner": {
  "example": "import doctest\n# doctest.DocTestRunner の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "email.message.MIMEPart": {
  "example": "import email.message",
  "stdout": "",
  "exc": null
 },
 "enum.Enum.__format__": {
  "example": "from enum import Enum\nColor = Enum('Color', 'RED GREEN')\nprint(format(Color.RED))",
  "stdout": "Color.RED\n",
  "exc": null
 },
 "enum.EnumType": {
  "example": "from enum import EnumType\nprint(EnumType)",
  "stdout": "<class 'enum.EnumType'>\n",
  "exc": null
 },
 "enum.property": {
  "example": "from enum import property as ep\nprint(ep)",
  "stdout": "<class 'enum.property'>\n",
  "exc": null
 },
 "errno.E2BIG": {
  "example": "import errno\nprint(errno.E2BIG)",
  "stdout": "7\n",
  "exc": null
 },
 "errno.EACCES": {
  "example": "import errno\nprint(errno.EACCES)",
  "stdout": "13\n",
  "exc": null
 },
 "errno.EADDRINUSE": {
  "example": "import errno\nprint(errno.EADDRINUSE)",
  "stdout": "98\n",
  "exc": null
 },
 "errno.EADDRNOTAVAIL": {
  "example": "import errno\nprint(errno.EADDRNOTAVAIL)",
  "stdout": "99\n",
  "exc": null
 },
 "errno.EADV": {
  "example": "import errno\nprint(errno.EADV)",
  "stdout": "68\n",
  "exc": null
 },
 "errno.EAFNOSUPPORT": {
  "example": "import errno\nprint(errno.EAFNOSUPPORT)",
  "stdout": "97\n",
  "exc": null
 },
 "errno.EAGAIN": {
  "example": "import errno\nprint(errno.EAGAIN)",
  "stdout": "11\n",
  "exc": null
 },
 "errno.EALREADY": {
  "example": "import errno\nprint(errno.EALREADY)",
  "stdout": "114\n",
  "exc": null
 },
 "errno.EAUTH": {
  "example": "import errno\nprint(errno.EAUTH)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EBADARCH": {
  "example": "import errno\nprint(errno.EBADARCH)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EBADE": {
  "example": "import errno\nprint(errno.EBADE)",
  "stdout": "52\n",
  "exc": null
 },
 "errno.EBADEXEC": {
  "example": "import errno\nprint(errno.EBADEXEC)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EBADF": {
  "example": "import errno\nprint(errno.EBADF)",
  "stdout": "9\n",
  "exc": null
 },
 "errno.EBADFD": {
  "example": "import errno\nprint(errno.EBADFD)",
  "stdout": "77\n",
  "exc": null
 },
 "errno.EBADMACHO": {
  "example": "import errno\nprint(errno.EBADMACHO)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EBADMSG": {
  "example": "import errno\nprint(errno.EBADMSG)",
  "stdout": "74\n",
  "exc": null
 },
 "errno.EBADR": {
  "example": "import errno\nprint(errno.EBADR)",
  "stdout": "53\n",
  "exc": null
 },
 "errno.EBADRPC": {
  "example": "import errno\nprint(errno.EBADRPC)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EBADRQC": {
  "example": "import errno\nprint(errno.EBADRQC)",
  "stdout": "56\n",
  "exc": null
 },
 "errno.EBADSLT": {
  "example": "import errno\nprint(errno.EBADSLT)",
  "stdout": "57\n",
  "exc": null
 },
 "errno.EBFONT": {
  "example": "import errno\nprint(errno.EBFONT)",
  "stdout": "59\n",
  "exc": null
 },
 "errno.EBUSY": {
  "example": "import errno\nprint(errno.EBUSY)",
  "stdout": "16\n",
  "exc": null
 },
 "errno.ECANCELED": {
  "example": "import errno\nprint(errno.ECANCELED)",
  "stdout": "125\n",
  "exc": null
 },
 "errno.ECHILD": {
  "example": "import errno\nprint(errno.ECHILD)",
  "stdout": "10\n",
  "exc": null
 },
 "errno.ECHRNG": {
  "example": "import errno\nprint(errno.ECHRNG)",
  "stdout": "44\n",
  "exc": null
 },
 "errno.ECOMM": {
  "example": "import errno\nprint(errno.ECOMM)",
  "stdout": "70\n",
  "exc": null
 },
 "errno.ECONNABORTED": {
  "example": "import errno\nprint(errno.ECONNABORTED)",
  "stdout": "103\n",
  "exc": null
 },
 "errno.ECONNREFUSED": {
  "example": "import errno\nprint(errno.ECONNREFUSED)",
  "stdout": "111\n",
  "exc": null
 },
 "errno.ECONNRESET": {
  "example": "import errno\nprint(errno.ECONNRESET)",
  "stdout": "104\n",
  "exc": null
 },
 "errno.EDEADLK": {
  "example": "import errno\nprint(errno.EDEADLK)",
  "stdout": "35\n",
  "exc": null
 },
 "errno.EDEADLOCK": {
  "example": "import errno\nprint(errno.EDEADLOCK)",
  "stdout": "35\n",
  "exc": null
 },
 "errno.EDESTADDRREQ": {
  "example": "import errno\nprint(errno.EDESTADDRREQ)",
  "stdout": "89\n",
  "exc": null
 },
 "errno.EDEVERR": {
  "example": "import errno\nprint(errno.EDEVERR)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EDOM": {
  "example": "import errno\nprint(errno.EDOM)",
  "stdout": "33\n",
  "exc": null
 },
 "errno.EDOTDOT": {
  "example": "import errno\nprint(errno.EDOTDOT)",
  "stdout": "73\n",
  "exc": null
 },
 "errno.EDQUOT": {
  "example": "import errno\nprint(errno.EDQUOT)",
  "stdout": "122\n",
  "exc": null
 },
 "errno.EEXIST": {
  "example": "import errno\nprint(errno.EEXIST)",
  "stdout": "17\n",
  "exc": null
 },
 "errno.EFAULT": {
  "example": "import errno\nprint(errno.EFAULT)",
  "stdout": "14\n",
  "exc": null
 },
 "errno.EFBIG": {
  "example": "import errno\nprint(errno.EFBIG)",
  "stdout": "27\n",
  "exc": null
 },
 "errno.EFTYPE": {
  "example": "import errno\nprint(errno.EFTYPE)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EHOSTDOWN": {
  "example": "import errno\nprint(errno.EHOSTDOWN)",
  "stdout": "112\n",
  "exc": null
 },
 "errno.EHOSTUNREACH": {
  "example": "import errno\nprint(errno.EHOSTUNREACH)",
  "stdout": "113\n",
  "exc": null
 },
 "errno.EHWPOISON": {
  "example": "import errno\nprint(errno.EHWPOISON)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EIDRM": {
  "example": "import errno\nprint(errno.EIDRM)",
  "stdout": "43\n",
  "exc": null
 },
 "errno.EILSEQ": {
  "example": "import errno\nprint(errno.EILSEQ)",
  "stdout": "84\n",
  "exc": null
 },
 "errno.EINPROGRESS": {
  "example": "import errno\nprint(errno.EINPROGRESS)",
  "stdout": "115\n",
  "exc": null
 },
 "errno.EINTR": {
  "example": "import errno\nprint(errno.EINTR)",
  "stdout": "4\n",
  "exc": null
 },
 "errno.EINVAL": {
  "example": "import errno\nprint(errno.EINVAL)",
  "stdout": "22\n",
  "exc": null
 },
 "errno.EIO": {
  "example": "import errno\nprint(errno.EIO)",
  "stdout": "5\n",
  "exc": null
 },
 "errno.EISCONN": {
  "example": "import errno\nprint(errno.EISCONN)",
  "stdout": "106\n",
  "exc": null
 },
 "errno.EISDIR": {
  "example": "import errno\nprint(errno.EISDIR)",
  "stdout": "21\n",
  "exc": null
 },
 "errno.EISNAM": {
  "example": "import errno\nprint(errno.EISNAM)",
  "stdout": "120\n",
  "exc": null
 },
 "errno.EKEYEXPIRED": {
  "example": "import errno\nprint(errno.EKEYEXPIRED)",
  "stdout": "127\n",
  "exc": null
 },
 "errno.EKEYREJECTED": {
  "example": "import errno\nprint(errno.EKEYREJECTED)",
  "stdout": "129\n",
  "exc": null
 },
 "errno.EKEYREVOKED": {
  "example": "import errno\nprint(errno.EKEYREVOKED)",
  "stdout": "128\n",
  "exc": null
 },
 "errno.EL2HLT": {
  "example": "import errno\nprint(errno.EL2HLT)",
  "stdout": "51\n",
  "exc": null
 },
 "errno.EL2NSYNC": {
  "example": "import errno\nprint(errno.EL2NSYNC)",
  "stdout": "45\n",
  "exc": null
 },
 "errno.EL3HLT": {
  "example": "import errno\nprint(errno.EL3HLT)",
  "stdout": "46\n",
  "exc": null
 },
 "errno.EL3RST": {
  "example": "import errno\nprint(errno.EL3RST)",
  "stdout": "47\n",
  "exc": null
 },
 "errno.ELIBACC": {
  "example": "import errno\nprint(errno.ELIBACC)",
  "stdout": "79\n",
  "exc": null
 },
 "errno.ELIBBAD": {
  "example": "import errno\nprint(errno.ELIBBAD)",
  "stdout": "80\n",
  "exc": null
 },
 "errno.ELIBEXEC": {
  "example": "import errno\nprint(errno.ELIBEXEC)",
  "stdout": "83\n",
  "exc": null
 },
 "errno.ELIBMAX": {
  "example": "import errno\nprint(errno.ELIBMAX)",
  "stdout": "82\n",
  "exc": null
 },
 "errno.ELIBSCN": {
  "example": "import errno\nprint(errno.ELIBSCN)",
  "stdout": "81\n",
  "exc": null
 },
 "errno.ELNRNG": {
  "example": "import errno\nprint(errno.ELNRNG)",
  "stdout": "48\n",
  "exc": null
 },
 "errno.ELOCKUNMAPPED": {
  "example": "import errno\nprint(errno.ELOCKUNMAPPED)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ELOOP": {
  "example": "import errno\nprint(errno.ELOOP)",
  "stdout": "40\n",
  "exc": null
 },
 "errno.EMEDIUMTYPE": {
  "example": "import errno\nprint(errno.EMEDIUMTYPE)",
  "stdout": "124\n",
  "exc": null
 },
 "errno.EMFILE": {
  "example": "import errno\nprint(errno.EMFILE)",
  "stdout": "24\n",
  "exc": null
 },
 "errno.EMLINK": {
  "example": "import errno\nprint(errno.EMLINK)",
  "stdout": "31\n",
  "exc": null
 },
 "errno.EMSGSIZE": {
  "example": "import errno\nprint(errno.EMSGSIZE)",
  "stdout": "90\n",
  "exc": null
 },
 "errno.EMULTIHOP": {
  "example": "import errno\nprint(errno.EMULTIHOP)",
  "stdout": "72\n",
  "exc": null
 },
 "errno.ENAMETOOLONG": {
  "example": "import errno\nprint(errno.ENAMETOOLONG)",
  "stdout": "36\n",
  "exc": null
 },
 "errno.ENAVAIL": {
  "example": "import errno\nprint(errno.ENAVAIL)",
  "stdout": "119\n",
  "exc": null
 },
 "errno.ENEEDAUTH": {
  "example": "import errno\nprint(errno.ENEEDAUTH)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ENETDOWN": {
  "example": "import errno\nprint(errno.ENETDOWN)",
  "stdout": "100\n",
  "exc": null
 },
 "errno.ENETRESET": {
  "example": "import errno\nprint(errno.ENETRESET)",
  "stdout": "102\n",
  "exc": null
 },
 "errno.ENETUNREACH": {
  "example": "import errno\nprint(errno.ENETUNREACH)",
  "stdout": "101\n",
  "exc": null
 },
 "errno.ENFILE": {
  "example": "import errno\nprint(errno.ENFILE)",
  "stdout": "23\n",
  "exc": null
 },
 "errno.ENOANO": {
  "example": "import errno\nprint(errno.ENOANO)",
  "stdout": "55\n",
  "exc": null
 },
 "errno.ENOATTR": {
  "example": "import errno\nprint(errno.ENOATTR)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ENOBUFS": {
  "example": "import errno\nprint(errno.ENOBUFS)",
  "stdout": "105\n",
  "exc": null
 },
 "errno.ENOCSI": {
  "example": "import errno\nprint(errno.ENOCSI)",
  "stdout": "50\n",
  "exc": null
 },
 "errno.ENODATA": {
  "example": "import errno\nprint(errno.ENODATA)",
  "stdout": "61\n",
  "exc": null
 },
 "errno.ENODEV": {
  "example": "import errno\nprint(errno.ENODEV)",
  "stdout": "19\n",
  "exc": null
 },
 "errno.ENOENT": {
  "example": "import errno\nprint(errno.ENOENT)",
  "stdout": "2\n",
  "exc": null
 },
 "errno.ENOEXEC": {
  "example": "import errno\nprint(errno.ENOEXEC)",
  "stdout": "8\n",
  "exc": null
 },
 "errno.ENOKEY": {
  "example": "import errno\nprint(errno.ENOKEY)",
  "stdout": "126\n",
  "exc": null
 },
 "errno.ENOLCK": {
  "example": "import errno\nprint(errno.ENOLCK)",
  "stdout": "37\n",
  "exc": null
 },
 "errno.ENOLINK": {
  "example": "import errno\nprint(errno.ENOLINK)",
  "stdout": "67\n",
  "exc": null
 },
 "errno.ENOMEDIUM": {
  "example": "import errno\nprint(errno.ENOMEDIUM)",
  "stdout": "123\n",
  "exc": null
 },
 "errno.ENOMEM": {
  "example": "import errno\nprint(errno.ENOMEM)",
  "stdout": "12\n",
  "exc": null
 },
 "errno.ENOMSG": {
  "example": "import errno\nprint(errno.ENOMSG)",
  "stdout": "42\n",
  "exc": null
 },
 "errno.ENONET": {
  "example": "import errno\nprint(errno.ENONET)",
  "stdout": "64\n",
  "exc": null
 },
 "errno.ENOPKG": {
  "example": "import errno\nprint(errno.ENOPKG)",
  "stdout": "65\n",
  "exc": null
 },
 "errno.ENOPOLICY": {
  "example": "import errno\nprint(errno.ENOPOLICY)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ENOPROTOOPT": {
  "example": "import errno\nprint(errno.ENOPROTOOPT)",
  "stdout": "92\n",
  "exc": null
 },
 "errno.ENOSPC": {
  "example": "import errno\nprint(errno.ENOSPC)",
  "stdout": "28\n",
  "exc": null
 },
 "errno.ENOSR": {
  "example": "import errno\nprint(errno.ENOSR)",
  "stdout": "63\n",
  "exc": null
 },
 "errno.ENOSTR": {
  "example": "import errno\nprint(errno.ENOSTR)",
  "stdout": "60\n",
  "exc": null
 },
 "errno.ENOSYS": {
  "example": "import errno\nprint(errno.ENOSYS)",
  "stdout": "38\n",
  "exc": null
 },
 "errno.ENOTACTIVE": {
  "example": "import errno\nprint(errno.ENOTACTIVE)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ENOTBLK": {
  "example": "import errno\nprint(errno.ENOTBLK)",
  "stdout": "15\n",
  "exc": null
 },
 "errno.ENOTCAPABLE": {
  "example": "import errno\nprint(errno.ENOTCAPABLE)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ENOTCONN": {
  "example": "import errno\nprint(errno.ENOTCONN)",
  "stdout": "107\n",
  "exc": null
 },
 "errno.ENOTDIR": {
  "example": "import errno\nprint(errno.ENOTDIR)",
  "stdout": "20\n",
  "exc": null
 },
 "errno.ENOTEMPTY": {
  "example": "import errno\nprint(errno.ENOTEMPTY)",
  "stdout": "39\n",
  "exc": null
 },
 "errno.ENOTNAM": {
  "example": "import errno\nprint(errno.ENOTNAM)",
  "stdout": "118\n",
  "exc": null
 },
 "errno.ENOTRECOVERABLE": {
  "example": "import errno\nprint(errno.ENOTRECOVERABLE)",
  "stdout": "131\n",
  "exc": null
 },
 "errno.ENOTSOCK": {
  "example": "import errno\nprint(errno.ENOTSOCK)",
  "stdout": "88\n",
  "exc": null
 },
 "errno.ENOTSUP": {
  "example": "import errno\nprint(errno.ENOTSUP)",
  "stdout": "95\n",
  "exc": null
 },
 "errno.ENOTTY": {
  "example": "import errno\nprint(errno.ENOTTY)",
  "stdout": "25\n",
  "exc": null
 },
 "errno.ENOTUNIQ": {
  "example": "import errno\nprint(errno.ENOTUNIQ)",
  "stdout": "76\n",
  "exc": null
 },
 "errno.ENXIO": {
  "example": "import errno\nprint(errno.ENXIO)",
  "stdout": "6\n",
  "exc": null
 },
 "errno.EOPNOTSUPP": {
  "example": "import errno\nprint(errno.EOPNOTSUPP)",
  "stdout": "95\n",
  "exc": null
 },
 "errno.EOVERFLOW": {
  "example": "import errno\nprint(errno.EOVERFLOW)",
  "stdout": "75\n",
  "exc": null
 },
 "errno.EOWNERDEAD": {
  "example": "import errno\nprint(errno.EOWNERDEAD)",
  "stdout": "130\n",
  "exc": null
 },
 "errno.EPERM": {
  "example": "import errno\nprint(errno.EPERM)",
  "stdout": "1\n",
  "exc": null
 },
 "errno.EPFNOSUPPORT": {
  "example": "import errno\nprint(errno.EPFNOSUPPORT)",
  "stdout": "96\n",
  "exc": null
 },
 "errno.EPIPE": {
  "example": "import errno\nprint(errno.EPIPE)",
  "stdout": "32\n",
  "exc": null
 },
 "errno.EPROCLIM": {
  "example": "import errno\nprint(errno.EPROCLIM)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EPROCUNAVAIL": {
  "example": "import errno\nprint(errno.EPROCUNAVAIL)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EPROGMISMATCH": {
  "example": "import errno\nprint(errno.EPROGMISMATCH)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EPROGUNAVAIL": {
  "example": "import errno\nprint(errno.EPROGUNAVAIL)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EPROTO": {
  "example": "import errno\nprint(errno.EPROTO)",
  "stdout": "71\n",
  "exc": null
 },
 "errno.EPROTONOSUPPORT": {
  "example": "import errno\nprint(errno.EPROTONOSUPPORT)",
  "stdout": "93\n",
  "exc": null
 },
 "errno.EPROTOTYPE": {
  "example": "import errno\nprint(errno.EPROTOTYPE)",
  "stdout": "91\n",
  "exc": null
 },
 "errno.EPWROFF": {
  "example": "import errno\nprint(errno.EPWROFF)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.EQFULL": {
  "example": "import errno\nprint(errno.EQFULL)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ERANGE": {
  "example": "import errno\nprint(errno.ERANGE)",
  "stdout": "34\n",
  "exc": null
 },
 "errno.EREMCHG": {
  "example": "import errno\nprint(errno.EREMCHG)",
  "stdout": "78\n",
  "exc": null
 },
 "errno.EREMOTE": {
  "example": "import errno\nprint(errno.EREMOTE)",
  "stdout": "66\n",
  "exc": null
 },
 "errno.EREMOTEIO": {
  "example": "import errno\nprint(errno.EREMOTEIO)",
  "stdout": "121\n",
  "exc": null
 },
 "errno.ERESTART": {
  "example": "import errno\nprint(errno.ERESTART)",
  "stdout": "85\n",
  "exc": null
 },
 "errno.ERFKILL": {
  "example": "import errno\nprint(errno.ERFKILL)",
  "stdout": "132\n",
  "exc": null
 },
 "errno.EROFS": {
  "example": "import errno\nprint(errno.EROFS)",
  "stdout": "30\n",
  "exc": null
 },
 "errno.ERPCMISMATCH": {
  "example": "import errno\nprint(errno.ERPCMISMATCH)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ESHLIBVERS": {
  "example": "import errno\nprint(errno.ESHLIBVERS)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "errno.ESHUTDOWN": {
  "example": "import errno\nprint(errno.ESHUTDOWN)",
  "stdout": "108\n",
  "exc": null
 },
 "errno.ESOCKTNOSUPPORT": {
  "example": "import errno\nprint(errno.ESOCKTNOSUPPORT)",
  "stdout": "94\n",
  "exc": null
 },
 "errno.ESPIPE": {
  "example": "import errno\nprint(errno.ESPIPE)",
  "stdout": "29\n",
  "exc": null
 },
 "errno.ESRCH": {
  "example": "import errno\nprint(errno.ESRCH)",
  "stdout": "3\n",
  "exc": null
 },
 "errno.ESRMNT": {
  "example": "import errno\nprint(errno.ESRMNT)",
  "stdout": "69\n",
  "exc": null
 },
 "errno.ESTALE": {
  "example": "import errno\nprint(errno.ESTALE)",
  "stdout": "116\n",
  "exc": null
 },
 "errno.ESTRPIPE": {
  "example": "import errno\nprint(errno.ESTRPIPE)",
  "stdout": "86\n",
  "exc": null
 },
 "errno.ETIME": {
  "example": "import errno\nprint(errno.ETIME)",
  "stdout": "62\n",
  "exc": null
 },
 "errno.ETIMEDOUT": {
  "example": "import errno\nprint(errno.ETIMEDOUT)",
  "stdout": "110\n",
  "exc": null
 },
 "errno.ETOOMANYREFS": {
  "example": "import errno\nprint(errno.ETOOMANYREFS)",
  "stdout": "109\n",
  "exc": null
 },
 "errno.ETXTBSY": {
  "example": "import errno\nprint(errno.ETXTBSY)",
  "stdout": "26\n",
  "exc": null
 },
 "errno.EUCLEAN": {
  "example": "import errno\nprint(errno.EUCLEAN)",
  "stdout": "117\n",
  "exc": null
 },
 "errno.EUNATCH": {
  "example": "import errno\nprint(errno.EUNATCH)",
  "stdout": "49\n",
  "exc": null
 },
 "errno.EUSERS": {
  "example": "import errno\nprint(errno.EUSERS)",
  "stdout": "87\n",
  "exc": null
 },
 "errno.EWOULDBLOCK": {
  "example": "import errno\nprint(errno.EWOULDBLOCK)",
  "stdout": "11\n",
  "exc": null
 },
 "errno.EXDEV": {
  "example": "import errno\nprint(errno.EXDEV)",
  "stdout": "18\n",
  "exc": null
 },
 "errno.EXFULL": {
  "example": "import errno\nprint(errno.EXFULL)",
  "stdout": "54\n",
  "exc": null
 },
 "errno.errorcode": {
  "example": "import errno\nprint(errno.errorcode)",
  "stdout": "{19: 'ENODEV', 50: 'ENOCSI', 113: 'EHOSTUNREACH', 42: 'ENOMSG', 117: 'EUCLEAN', 45: 'EL2NSYNC', 51: 'EL2HLT', 61: 'ENODATA', 15: 'ENOTBLK', 38: 'ENOSYS', 32: 'EPIPE', 22: 'EINVAL', 75: 'EOVERFLOW', 68: 'EADV', 4: 'EINTR', 87: 'EUSERS', 39: 'ENOTEMPTY', 105: 'ENOBUFS', 71: 'EPROTO', 66: 'EREMOTE', 119: 'ENAVAIL', 10: 'ECHILD', 40: 'ELOOP', 18: 'EXDEV', 7: 'E2BIG', 3: 'ESRCH', 90: 'EMSGSIZE', 97: 'EAFNOSUPPORT', 53: 'EBADR', 112: 'EHOSTDOWN', 96: 'EPFNOSUPPORT', 92: 'ENOPROTOOPT', 16: 'EBUSY', 11: 'EAGAIN', 77: 'EBADFD', 73: 'EDOTDOT', 106: 'EISCONN', 55: 'ENOANO', 108: 'ESHUTDOWN', 44: 'ECHRNG', 80: 'ELIBBAD', 64: 'ENONET', 52: 'EBADE', 9: 'EBADF', 72: 'EMULTIHOP', 5: 'EIO', 49: 'EUNATCH', 91: 'EPROTOTYPE', 28: 'ENOSPC', 8: 'ENOEXEC', 114: 'EALREADY', 100: 'ENETDOWN', 118: 'ENOTNAM', 13: 'EACCES', 48: 'ELNRNG', 84: 'EILSEQ', 20: 'ENOTDIR', 76: 'ENOTUNIQ', 1: 'EPERM', 33: 'EDOM', 54: 'EXFULL', 111: 'ECONNREFUSED', 21: 'EISDIR', 93: 'EPROTONOSUPPORT', 30: 'EROFS', 99: 'EADDRNOTAVAIL', 43: 'EIDRM', 70: 'ECOMM', 69: 'ESRMNT', 121: 'EREMOTEIO', 47: 'EL3RST', 74: 'EBADMSG', 23: 'ENFILE', 82: 'ELIBMAX', 29: 'ESPIPE', 67: 'ENOLINK', 102: 'ENETRESET', 110: 'ETIMEDOUT', 2: 'ENOENT', 17: 'EEXIST', 122: 'EDQUOT', 60: 'ENOSTR', 57: 'EBADSLT', 56: 'EBADRQC', 79: 'ELIBACC', 14: 'EFAULT', 27: 'EFBIG', 35: 'EDEADLOCK', 107: 'ENOTCONN', 89: 'EDESTADDRREQ', 81: 'ELIBSCN', 37: 'ENOLCK', 120: 'EISNAM', 103: 'ECONNABORTED', 101: 'ENETUNREACH', 116: 'ESTALE', 63: 'ENOSR', 12: 'ENOMEM', 88: 'ENOTSOCK', 86: 'ESTRPIPE', 31: 'EMLINK', 34: 'ERANGE', 83: 'ELIBEXEC', 46: 'EL3HLT', 104: 'ECONNRESET', 98: 'EADDRINUSE', 95: 'ENOTSUP', 78: 'EREMCHG', 36: 'ENAMETOOLONG', 25: 'ENOTTY', 85: 'ERESTART', 94: 'ESOCKTNOSUPPORT', 62: 'ETIME', 59: 'EBFONT', 109: 'ETOOMANYREFS', 24: 'EMFILE', 26: 'ETXTBSY', 115: 'EINPROGRESS', 6: 'ENXIO', 65: 'ENOPKG', 123: 'ENOMEDIUM', 124: 'EMEDIUMTYPE', 125: 'ECANCELED', 126: 'ENOKEY', 127: 'EKEYEXPIRED', 128: 'EKEYREVOKED', 129: 'EKEYREJECTED', 130: 'EOWNERDEAD', 131: 'ENOTRECOVERABLE', 132: 'ERFKILL'}\n",
  "exc": null
 },
 "gc.DEBUG_COLLECTABLE": {
  "example": "import gc\nprint(gc.DEBUG_COLLECTABLE)",
  "stdout": "2\n",
  "exc": null
 },
 "gc.DEBUG_LEAK": {
  "example": "import gc\nprint(gc.DEBUG_LEAK)",
  "stdout": "38\n",
  "exc": null
 },
 "gc.DEBUG_SAVEALL": {
  "example": "import gc\nprint(gc.DEBUG_SAVEALL)",
  "stdout": "32\n",
  "exc": null
 },
 "gc.DEBUG_STATS": {
  "example": "import gc\nprint(gc.DEBUG_STATS)",
  "stdout": "1\n",
  "exc": null
 },
 "gc.DEBUG_UNCOLLECTABLE": {
  "example": "import gc\nprint(gc.DEBUG_UNCOLLECTABLE)",
  "stdout": "4\n",
  "exc": null
 },
 "gc.callbacks": {
  "example": "import gc\nprint(gc.callbacks)",
  "stdout": "[]\n",
  "exc": null
 },
 "gc.garbage": {
  "example": "import gc\nprint(gc.garbage)",
  "stdout": "[]\n",
  "exc": null
 },
 "hashlib.blake2b.MAX_DIGEST_SIZE": {
  "example": "import hashlib\nhashlib.blake2b.MAX_DIGEST_SIZE",
  "stdout": "",
  "exc": null
 },
 "hashlib.blake2b.MAX_KEY_SIZE": {
  "example": "import hashlib\nhashlib.blake2b.MAX_KEY_SIZE",
  "stdout": "",
  "exc": null
 },
 "hashlib.blake2b.PERSON_SIZE": {
  "example": "import hashlib\nhashlib.blake2b.PERSON_SIZE",
  "stdout": "",
  "exc": null
 },
 "hashlib.blake2b.SALT_SIZE": {
  "example": "import hashlib\nhashlib.blake2b.SALT_SIZE",
  "stdout": "",
  "exc": null
 },
 "hashlib.blake2s.MAX_DIGEST_SIZE": {
  "example": "import hashlib\nhashlib.blake2s.MAX_DIGEST_SIZE",
  "stdout": "",
  "exc": null
 },
 "hashlib.blake2s.MAX_KEY_SIZE": {
  "example": "import hashlib\nhashlib.blake2s.MAX_KEY_SIZE",
  "stdout": "",
  "exc": null
 },
 "hashlib.blake2s.PERSON_SIZE": {
  "example": "import hashlib\nhashlib.blake2s.PERSON_SIZE",
  "stdout": "",
  "exc": null
 },
 "hashlib.blake2s.SALT_SIZE": {
  "example": "import hashlib\nhashlib.blake2s.SALT_SIZE",
  "stdout": "",
  "exc": null
 },
 "importlib.abc.ExecutionLoader": {
  "example": "import importlib.abc\n# importlib.abc.ExecutionLoader の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.abc.FileLoader": {
  "example": "import importlib.abc\n# importlib.abc.FileLoader の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.abc.InspectLoader": {
  "example": "import importlib.abc\n# importlib.abc.InspectLoader の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.abc.MetaPathFinder": {
  "example": "import importlib.abc\n# importlib.abc.MetaPathFinder の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.abc.PathEntryFinder": {
  "example": "import importlib.abc\n# importlib.abc.PathEntryFinder の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.abc.ResourceLoader": {
  "example": "import importlib.abc\n# importlib.abc.ResourceLoader の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.abc.SourceLoader": {
  "example": "import importlib.abc\n# importlib.abc.SourceLoader の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.machinery.BYTECODE_SUFFIXES": {
  "example": "import importlib.machinery\n# importlib.machinery.BYTECODE_SUFFIXES の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.machinery.DEBUG_BYTECODE_SUFFIXES": {
  "example": "import importlib.machinery\n# importlib.machinery.DEBUG_BYTECODE_SUFFIXES の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.machinery.EXTENSION_SUFFIXES": {
  "example": "import importlib.machinery\n# importlib.machinery.EXTENSION_SUFFIXES の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.machinery.OPTIMIZED_BYTECODE_SUFFIXES": {
  "example": "import importlib.machinery\n# importlib.machinery.OPTIMIZED_BYTECODE_SUFFIXES の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.metadata.Distribution": {
  "example": "import importlib.metadata\n# importlib.metadata.Distribution の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.metadata.DistributionFinder": {
  "example": "import importlib.metadata\n# importlib.metadata.DistributionFinder の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.metadata.EntryPoint": {
  "example": "import importlib.metadata\n# importlib.metadata.EntryPoint の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.metadata.EntryPoints": {
  "example": "import importlib.metadata\n# importlib.metadata.EntryPoints の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.metadata.PackagePath": {
  "example": "import importlib.metadata\n# importlib.metadata.PackagePath の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.resources.abc.ResourceReader": {
  "example": "import importlib.resources.abc\n# importlib.resources.abc.ResourceReader の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.resources.abc.Traversable": {
  "example": "import importlib.resources.abc\n# importlib.resources.abc.Traversable の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.resources.abc.TraversableResources": {
  "example": "import importlib.resources.abc\n# importlib.resources.abc.TraversableResources の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "importlib.util.LazyLoader": {
  "example": "import importlib.util\n# importlib.util.LazyLoader の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "inspect.FrameInfo": {
  "example": "import inspect\nprint(inspect.FrameInfo)",
  "stdout": "<class 'inspect.FrameInfo'>\n",
  "exc": null
 },
 "inspect.Traceback": {
  "example": "import inspect\nprint(inspect.Traceback)",
  "stdout": "<class 'inspect.Traceback'>\n",
  "exc": null
 },
 "io.text_encoding": {
  "example": "import io\nprint(io.text_encoding(\"utf-8\"))",
  "stdout": "utf-8\n",
  "exc": null
 },
 "locale.ABDAY_1": {
  "example": "import locale\nprint(locale.ABDAY_1)",
  "stdout": "131072\n",
  "exc": null
 },
 "locale.ABDAY_2": {
  "example": "import locale\nprint(locale.ABDAY_2)",
  "stdout": "131073\n",
  "exc": null
 },
 "locale.ABDAY_3": {
  "example": "import locale\nprint(locale.ABDAY_3)",
  "stdout": "131074\n",
  "exc": null
 },
 "locale.ABDAY_4": {
  "example": "import locale\nprint(locale.ABDAY_4)",
  "stdout": "131075\n",
  "exc": null
 },
 "locale.ABDAY_5": {
  "example": "import locale\nprint(locale.ABDAY_5)",
  "stdout": "131076\n",
  "exc": null
 },
 "locale.ABDAY_6": {
  "example": "import locale\nprint(locale.ABDAY_6)",
  "stdout": "131077\n",
  "exc": null
 },
 "locale.ABDAY_7": {
  "example": "import locale\nprint(locale.ABDAY_7)",
  "stdout": "131078\n",
  "exc": null
 },
 "locale.ABMON_1": {
  "example": "import locale\nprint(locale.ABMON_1)",
  "stdout": "131086\n",
  "exc": null
 },
 "locale.ABMON_10": {
  "example": "import locale\nprint(locale.ABMON_10)",
  "stdout": "131095\n",
  "exc": null
 },
 "locale.ABMON_11": {
  "example": "import locale\nprint(locale.ABMON_11)",
  "stdout": "131096\n",
  "exc": null
 },
 "locale.ABMON_12": {
  "example": "import locale\nprint(locale.ABMON_12)",
  "stdout": "131097\n",
  "exc": null
 },
 "locale.ABMON_2": {
  "example": "import locale\nprint(locale.ABMON_2)",
  "stdout": "131087\n",
  "exc": null
 },
 "locale.ABMON_3": {
  "example": "import locale\nprint(locale.ABMON_3)",
  "stdout": "131088\n",
  "exc": null
 },
 "locale.ABMON_4": {
  "example": "import locale\nprint(locale.ABMON_4)",
  "stdout": "131089\n",
  "exc": null
 },
 "locale.ABMON_5": {
  "example": "import locale\nprint(locale.ABMON_5)",
  "stdout": "131090\n",
  "exc": null
 },
 "locale.ABMON_6": {
  "example": "import locale\nprint(locale.ABMON_6)",
  "stdout": "131091\n",
  "exc": null
 },
 "locale.ABMON_7": {
  "example": "import locale\nprint(locale.ABMON_7)",
  "stdout": "131092\n",
  "exc": null
 },
 "locale.ABMON_8": {
  "example": "import locale\nprint(locale.ABMON_8)",
  "stdout": "131093\n",
  "exc": null
 },
 "locale.ABMON_9": {
  "example": "import locale\nprint(locale.ABMON_9)",
  "stdout": "131094\n",
  "exc": null
 },
 "locale.ALT_DIGITS": {
  "example": "import locale\nprint(locale.ALT_DIGITS)",
  "stdout": "131119\n",
  "exc": null
 },
 "locale.CHAR_MAX": {
  "example": "import locale\nprint(locale.CHAR_MAX)",
  "stdout": "127\n",
  "exc": null
 },
 "locale.CODESET": {
  "example": "import locale\nprint(locale.CODESET)",
  "stdout": "14\n",
  "exc": null
 },
 "locale.CRNCYSTR": {
  "example": "import locale\nprint(locale.CRNCYSTR)",
  "stdout": "262159\n",
  "exc": null
 },
 "locale.DAY_1": {
  "example": "import locale\nprint(locale.DAY_1)",
  "stdout": "131079\n",
  "exc": null
 },
 "locale.DAY_2": {
  "example": "import locale\nprint(locale.DAY_2)",
  "stdout": "131080\n",
  "exc": null
 },
 "locale.DAY_3": {
  "example": "import locale\nprint(locale.DAY_3)",
  "stdout": "131081\n",
  "exc": null
 },
 "locale.DAY_4": {
  "example": "import locale\nprint(locale.DAY_4)",
  "stdout": "131082\n",
  "exc": null
 },
 "locale.DAY_5": {
  "example": "import locale\nprint(locale.DAY_5)",
  "stdout": "131083\n",
  "exc": null
 },
 "locale.DAY_6": {
  "example": "import locale\nprint(locale.DAY_6)",
  "stdout": "131084\n",
  "exc": null
 },
 "locale.DAY_7": {
  "example": "import locale\nprint(locale.DAY_7)",
  "stdout": "131085\n",
  "exc": null
 },
 "locale.D_FMT": {
  "example": "import locale\nprint(locale.D_FMT)",
  "stdout": "131113\n",
  "exc": null
 },
 "locale.D_T_FMT": {
  "example": "import locale\nprint(locale.D_T_FMT)",
  "stdout": "131112\n",
  "exc": null
 },
 "locale.ERA": {
  "example": "import locale\nprint(locale.ERA)",
  "stdout": "131116\n",
  "exc": null
 },
 "locale.ERA_D_FMT": {
  "example": "import locale\nprint(locale.ERA_D_FMT)",
  "stdout": "131118\n",
  "exc": null
 },
 "locale.ERA_D_T_FMT": {
  "example": "import locale\nprint(locale.ERA_D_T_FMT)",
  "stdout": "131120\n",
  "exc": null
 },
 "locale.ERA_T_FMT": {
  "example": "import locale\nprint(locale.ERA_T_FMT)",
  "stdout": "131121\n",
  "exc": null
 },
 "locale.LC_ALL": {
  "example": "import locale\nprint(locale.LC_ALL)",
  "stdout": "6\n",
  "exc": null
 },
 "locale.LC_COLLATE": {
  "example": "import locale\nprint(locale.LC_COLLATE)",
  "stdout": "3\n",
  "exc": null
 },
 "locale.LC_CTYPE": {
  "example": "import locale\nprint(locale.LC_CTYPE)",
  "stdout": "0\n",
  "exc": null
 },
 "locale.LC_MESSAGES": {
  "example": "import locale\nprint(locale.LC_MESSAGES)",
  "stdout": "5\n",
  "exc": null
 },
 "locale.LC_MONETARY": {
  "example": "import locale\nprint(locale.LC_MONETARY)",
  "stdout": "4\n",
  "exc": null
 },
 "locale.LC_NUMERIC": {
  "example": "import locale\nprint(locale.LC_NUMERIC)",
  "stdout": "1\n",
  "exc": null
 },
 "locale.LC_TIME": {
  "example": "import locale\nprint(locale.LC_TIME)",
  "stdout": "2\n",
  "exc": null
 },
 "locale.MON_1": {
  "example": "import locale\nprint(locale.MON_1)",
  "stdout": "131098\n",
  "exc": null
 },
 "locale.MON_10": {
  "example": "import locale\nprint(locale.MON_10)",
  "stdout": "131107\n",
  "exc": null
 },
 "locale.MON_11": {
  "example": "import locale\nprint(locale.MON_11)",
  "stdout": "131108\n",
  "exc": null
 },
 "locale.MON_12": {
  "example": "import locale\nprint(locale.MON_12)",
  "stdout": "131109\n",
  "exc": null
 },
 "locale.MON_2": {
  "example": "import locale\nprint(locale.MON_2)",
  "stdout": "131099\n",
  "exc": null
 },
 "locale.MON_3": {
  "example": "import locale\nprint(locale.MON_3)",
  "stdout": "131100\n",
  "exc": null
 },
 "locale.MON_4": {
  "example": "import locale\nprint(locale.MON_4)",
  "stdout": "131101\n",
  "exc": null
 },
 "locale.MON_5": {
  "example": "import locale\nprint(locale.MON_5)",
  "stdout": "131102\n",
  "exc": null
 },
 "locale.MON_6": {
  "example": "import locale\nprint(locale.MON_6)",
  "stdout": "131103\n",
  "exc": null
 },
 "locale.MON_7": {
  "example": "import locale\nprint(locale.MON_7)",
  "stdout": "131104\n",
  "exc": null
 },
 "locale.MON_8": {
  "example": "import locale\nprint(locale.MON_8)",
  "stdout": "131105\n",
  "exc": null
 },
 "locale.MON_9": {
  "example": "import locale\nprint(locale.MON_9)",
  "stdout": "131106\n",
  "exc": null
 },
 "locale.NOEXPR": {
  "example": "import locale\nprint(locale.NOEXPR)",
  "stdout": "327681\n",
  "exc": null
 },
 "locale.RADIXCHAR": {
  "example": "import locale\nprint(locale.RADIXCHAR)",
  "stdout": "65536\n",
  "exc": null
 },
 "locale.THOUSEP": {
  "example": "import locale\nprint(locale.THOUSEP)",
  "stdout": "65537\n",
  "exc": null
 },
 "locale.T_FMT": {
  "example": "import locale\nprint(locale.T_FMT)",
  "stdout": "131114\n",
  "exc": null
 },
 "locale.T_FMT_AMPM": {
  "example": "import locale\nprint(locale.T_FMT_AMPM)",
  "stdout": "131115\n",
  "exc": null
 },
 "locale.YESEXPR": {
  "example": "import locale\nprint(locale.YESEXPR)",
  "stdout": "327680\n",
  "exc": null
 },
 "locale.atof": {
  "example": "import locale\nlocale.atof()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.atoi": {
  "example": "import locale\nlocale.atoi()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.bind_textdomain_codeset": {
  "example": "import locale\nlocale.bind_textdomain_codeset()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.bindtextdomain": {
  "example": "import locale\nlocale.bindtextdomain()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.currency": {
  "example": "import locale\nlocale.currency()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.dcgettext": {
  "example": "import locale\nlocale.dcgettext()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.delocalize": {
  "example": "import locale\nlocale.delocalize()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.dgettext": {
  "example": "import locale\nlocale.dgettext()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.format_string": {
  "example": "import locale\nlocale.format_string()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.getencoding": {
  "example": "import locale\nlocale.getencoding()",
  "stdout": "",
  "exc": null
 },
 "locale.getlocale": {
  "example": "import locale\nlocale.getlocale()",
  "stdout": "",
  "exc": null
 },
 "locale.getpreferredencoding": {
  "example": "import locale\nlocale.getpreferredencoding()",
  "stdout": "",
  "exc": null
 },
 "locale.gettext": {
  "example": "import locale\nlocale.gettext()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.localeconv": {
  "example": "import locale\nlocale.localeconv()",
  "stdout": "",
  "exc": null
 },
 "locale.localize": {
  "example": "import locale\nlocale.localize()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.nl_langinfo": {
  "example": "import locale\nlocale.nl_langinfo()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.setlocale": {
  "example": "import locale\nlocale.setlocale()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.str": {
  "example": "import locale\nlocale.str()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.strcoll": {
  "example": "import locale\nlocale.strcoll()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.strxfrm": {
  "example": "import locale\nlocale.strxfrm()",
  "stdout": "",
  "exc": "TypeError"
 },
 "locale.textdomain": {
  "example": "import locale\nlocale.textdomain()",
  "stdout": "",
  "exc": "TypeError"
 },
 "lzma.is_check_supported": {
  "example": "import lzma\nprint(lzma.is_check_supported(lzma.CHECK_CRC64))",
  "stdout": "True\n",
  "exc": null
 },
 "numbers.Rational.denominator": {
  "example": "from fractions import Fraction\nprint(Fraction(3, 4).denominator)",
  "stdout": "4\n",
  "exc": null
 },
 "numbers.Rational.numerator": {
  "example": "from fractions import Fraction\nprint(Fraction(3, 4).numerator)",
  "stdout": "3\n",
  "exc": null
 },
 "platform.android_ver": {
  "example": "import platform\nplatform.android_ver()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "platform.architecture": {
  "example": "import platform\nplatform.architecture()",
  "stdout": "",
  "exc": null
 },
 "platform.invalidate_caches": {
  "example": "import platform\nplatform.invalidate_caches()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "platform.ios_ver": {
  "example": "import platform\nplatform.ios_ver()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "platform.libc_ver": {
  "example": "import platform\nplatform.libc_ver()",
  "stdout": "",
  "exc": null
 },
 "platform.mac_ver": {
  "example": "import platform\nplatform.mac_ver()",
  "stdout": "",
  "exc": null
 },
 "platform.machine": {
  "example": "import platform\nplatform.machine()",
  "stdout": "",
  "exc": null
 },
 "platform.python_branch": {
  "example": "import platform\nplatform.python_branch()",
  "stdout": "",
  "exc": null
 },
 "platform.python_build": {
  "example": "import platform\nplatform.python_build()",
  "stdout": "",
  "exc": null
 },
 "platform.python_compiler": {
  "example": "import platform\nplatform.python_compiler()",
  "stdout": "",
  "exc": null
 },
 "platform.python_implementation": {
  "example": "import platform\nplatform.python_implementation()",
  "stdout": "",
  "exc": null
 },
 "platform.python_revision": {
  "example": "import platform\nplatform.python_revision()",
  "stdout": "",
  "exc": null
 },
 "platform.python_version": {
  "example": "import platform\nplatform.python_version()",
  "stdout": "",
  "exc": null
 },
 "platform.python_version_tuple": {
  "example": "import platform\nplatform.python_version_tuple()",
  "stdout": "",
  "exc": null
 },
 "platform.system": {
  "example": "import platform\nplatform.system()",
  "stdout": "",
  "exc": null
 },
 "platform.system_alias": {
  "example": "import platform\nplatform.system_alias()",
  "stdout": "",
  "exc": "TypeError"
 },
 "platform.win32_edition": {
  "example": "import platform\nplatform.win32_edition()",
  "stdout": "",
  "exc": null
 },
 "platform.win32_is_iot": {
  "example": "import platform\nplatform.win32_is_iot()",
  "stdout": "",
  "exc": null
 },
 "platform.win32_ver": {
  "example": "import platform\nplatform.win32_ver()",
  "stdout": "",
  "exc": null
 },
 "pstats.Stats": {
  "example": "import pstats\n# pstats.Stats の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "random.SystemRandom": {
  "example": "import random\nprint(random.SystemRandom().getstate())",
  "stdout": "",
  "exc": "NotImplementedError"
 },
 "re.RegexFlag": {
  "example": "import re\nprint(int(re.RegexFlag.IGNORECASE))",
  "stdout": "2\n",
  "exc": null
 },
 "site.PREFIXES": {
  "example": "import site\nprint(site.PREFIXES)",
  "stdout": "['/usr', '/usr']\n",
  "exc": null
 },
 "site.getsitepackages": {
  "example": "import site\nsite.getsitepackages()",
  "stdout": "",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_ARCHIVE": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_ARCHIVE)",
  "stdout": "32\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_COMPRESSED": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_COMPRESSED)",
  "stdout": "2048\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_DEVICE": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_DEVICE)",
  "stdout": "64\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_DIRECTORY": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_DIRECTORY)",
  "stdout": "16\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_ENCRYPTED": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_ENCRYPTED)",
  "stdout": "16384\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_HIDDEN": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_HIDDEN)",
  "stdout": "2\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_INTEGRITY_STREAM": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_INTEGRITY_STREAM)",
  "stdout": "32768\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_NORMAL": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_NORMAL)",
  "stdout": "128\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_NOT_CONTENT_INDEXED": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_NOT_CONTENT_INDEXED)",
  "stdout": "8192\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_NO_SCRUB_DATA": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_NO_SCRUB_DATA)",
  "stdout": "131072\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_OFFLINE": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_OFFLINE)",
  "stdout": "4096\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_READONLY": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_READONLY)",
  "stdout": "1\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_REPARSE_POINT": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_REPARSE_POINT)",
  "stdout": "1024\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_SPARSE_FILE": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_SPARSE_FILE)",
  "stdout": "512\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_SYSTEM": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_SYSTEM)",
  "stdout": "4\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_TEMPORARY": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_TEMPORARY)",
  "stdout": "256\n",
  "exc": null
 },
 "stat.FILE_ATTRIBUTE_VIRTUAL": {
  "example": "import stat\nprint(stat.FILE_ATTRIBUTE_VIRTUAL)",
  "stdout": "65536\n",
  "exc": null
 },
 "stat.IO_REPARSE_TAG_APPEXECLINK": {
  "example": "import stat\nprint(stat.IO_REPARSE_TAG_APPEXECLINK)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.IO_REPARSE_TAG_MOUNT_POINT": {
  "example": "import stat\nprint(stat.IO_REPARSE_TAG_MOUNT_POINT)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.IO_REPARSE_TAG_SYMLINK": {
  "example": "import stat\nprint(stat.IO_REPARSE_TAG_SYMLINK)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.SF_APPEND": {
  "example": "import stat\nprint(stat.SF_APPEND)",
  "stdout": "262144\n",
  "exc": null
 },
 "stat.SF_ARCHIVED": {
  "example": "import stat\nprint(stat.SF_ARCHIVED)",
  "stdout": "65536\n",
  "exc": null
 },
 "stat.SF_DATALESS": {
  "example": "import stat\nprint(stat.SF_DATALESS)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.SF_FIRMLINK": {
  "example": "import stat\nprint(stat.SF_FIRMLINK)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.SF_IMMUTABLE": {
  "example": "import stat\nprint(stat.SF_IMMUTABLE)",
  "stdout": "131072\n",
  "exc": null
 },
 "stat.SF_NOUNLINK": {
  "example": "import stat\nprint(stat.SF_NOUNLINK)",
  "stdout": "1048576\n",
  "exc": null
 },
 "stat.SF_RESTRICTED": {
  "example": "import stat\nprint(stat.SF_RESTRICTED)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.SF_SETTABLE": {
  "example": "import stat\nprint(stat.SF_SETTABLE)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.SF_SNAPSHOT": {
  "example": "import stat\nprint(stat.SF_SNAPSHOT)",
  "stdout": "2097152\n",
  "exc": null
 },
 "stat.SF_SUPPORTED": {
  "example": "import stat\nprint(stat.SF_SUPPORTED)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.SF_SYNTHETIC": {
  "example": "import stat\nprint(stat.SF_SYNTHETIC)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_APPEND": {
  "example": "import stat\nprint(stat.STATX_ATTR_APPEND)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_AUTOMOUNT": {
  "example": "import stat\nprint(stat.STATX_ATTR_AUTOMOUNT)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_COMPRESSED": {
  "example": "import stat\nprint(stat.STATX_ATTR_COMPRESSED)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_DAX": {
  "example": "import stat\nprint(stat.STATX_ATTR_DAX)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_ENCRYPTED": {
  "example": "import stat\nprint(stat.STATX_ATTR_ENCRYPTED)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_IMMUTABLE": {
  "example": "import stat\nprint(stat.STATX_ATTR_IMMUTABLE)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_MOUNT_ROOT": {
  "example": "import stat\nprint(stat.STATX_ATTR_MOUNT_ROOT)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_NODUMP": {
  "example": "import stat\nprint(stat.STATX_ATTR_NODUMP)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_VERITY": {
  "example": "import stat\nprint(stat.STATX_ATTR_VERITY)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.STATX_ATTR_WRITE_ATOMIC": {
  "example": "import stat\nprint(stat.STATX_ATTR_WRITE_ATOMIC)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.S_IFDOOR": {
  "example": "import stat\nprint(stat.S_IFDOOR)",
  "stdout": "0\n",
  "exc": null
 },
 "stat.S_IFPORT": {
  "example": "import stat\nprint(stat.S_IFPORT)",
  "stdout": "0\n",
  "exc": null
 },
 "stat.S_IFWHT": {
  "example": "import stat\nprint(stat.S_IFWHT)",
  "stdout": "0\n",
  "exc": null
 },
 "stat.S_ISDOOR": {
  "example": "import stat\nstat.S_ISDOOR()",
  "stdout": "",
  "exc": "TypeError"
 },
 "stat.S_ISPORT": {
  "example": "import stat\nstat.S_ISPORT()",
  "stdout": "",
  "exc": "TypeError"
 },
 "stat.S_ISWHT": {
  "example": "import stat\nstat.S_ISWHT()",
  "stdout": "",
  "exc": "TypeError"
 },
 "stat.UF_APPEND": {
  "example": "import stat\nprint(stat.UF_APPEND)",
  "stdout": "4\n",
  "exc": null
 },
 "stat.UF_COMPRESSED": {
  "example": "import stat\nprint(stat.UF_COMPRESSED)",
  "stdout": "32\n",
  "exc": null
 },
 "stat.UF_DATAVAULT": {
  "example": "import stat\nprint(stat.UF_DATAVAULT)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.UF_HIDDEN": {
  "example": "import stat\nprint(stat.UF_HIDDEN)",
  "stdout": "32768\n",
  "exc": null
 },
 "stat.UF_IMMUTABLE": {
  "example": "import stat\nprint(stat.UF_IMMUTABLE)",
  "stdout": "2\n",
  "exc": null
 },
 "stat.UF_NODUMP": {
  "example": "import stat\nprint(stat.UF_NODUMP)",
  "stdout": "1\n",
  "exc": null
 },
 "stat.UF_NOUNLINK": {
  "example": "import stat\nprint(stat.UF_NOUNLINK)",
  "stdout": "16\n",
  "exc": null
 },
 "stat.UF_OPAQUE": {
  "example": "import stat\nprint(stat.UF_OPAQUE)",
  "stdout": "8\n",
  "exc": null
 },
 "stat.UF_SETTABLE": {
  "example": "import stat\nprint(stat.UF_SETTABLE)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "stat.UF_TRACKED": {
  "example": "import stat\nprint(stat.UF_TRACKED)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys._clear_internal_caches": {
  "example": "import sys\nsys._clear_internal_caches()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys._clear_type_cache": {
  "example": "import sys\nsys._clear_type_cache()",
  "stdout": "",
  "exc": null
 },
 "sys._emscripten_info": {
  "example": "import sys\nprint(sys._emscripten_info)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys._emscripten_info.emscripten_version": {
  "example": "import sys\nprint(sys._emscripten_info.emscripten_version)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys._emscripten_info.pthreads": {
  "example": "import sys\nprint(sys._emscripten_info.pthreads)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys._emscripten_info.runtime": {
  "example": "import sys\nprint(sys._emscripten_info.runtime)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys._emscripten_info.shared_memory": {
  "example": "import sys\nprint(sys._emscripten_info.shared_memory)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys._is_gil_enabled": {
  "example": "import sys\nsys._is_gil_enabled()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys._path0": {
  "example": "import sys\nprint(sys._path0)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.abi_info": {
  "example": "import sys\nprint(sys.abi_info)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.abi_info.byteorder": {
  "example": "import sys\nprint(sys.abi_info.byteorder)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.abi_info.debug": {
  "example": "import sys\nprint(sys.abi_info.debug)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.abi_info.free_threaded": {
  "example": "import sys\nprint(sys.abi_info.free_threaded)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.abi_info.pointer_bits": {
  "example": "import sys\nprint(sys.abi_info.pointer_bits)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.abiflags": {
  "example": "import sys\nprint(sys.abiflags)",
  "stdout": "\n",
  "exc": null
 },
 "sys.api_version": {
  "example": "import sys\nprint(sys.api_version)",
  "stdout": "1013\n",
  "exc": null
 },
 "sys.base_exec_prefix": {
  "example": "import sys\nprint(sys.base_exec_prefix)",
  "stdout": "/usr\n",
  "exc": null
 },
 "sys.base_prefix": {
  "example": "import sys\nprint(sys.base_prefix)",
  "stdout": "/usr\n",
  "exc": null
 },
 "sys.byteorder": {
  "example": "import sys\nprint(sys.byteorder)",
  "stdout": "little\n",
  "exc": null
 },
 "sys.copyright": {
  "example": "import sys\nprint(sys.copyright)",
  "stdout": "Copyright (c) 2001-2023 Python Software Foundation.\nAll Rights Reserved.\n\nCopyright (c) 2000 BeOpen.com.\nAll Rights Reserved.\n\nCopyright (c) 1995-2001 Corporation for National Research Initiatives.\nAll Rights Reserved.\n\nCopyright (c) 1991-1995 Stichting Mathematisch Centrum, Amsterdam.\nAll Rights Reserved.\n",
  "exc": null
 },
 "sys.dllhandle": {
  "example": "import sys\nprint(sys.dllhandle)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.exec_prefix": {
  "example": "import sys\nprint(sys.exec_prefix)",
  "stdout": "/usr\n",
  "exc": null
 },
 "sys.float_repr_style": {
  "example": "import sys\nprint(sys.float_repr_style)",
  "stdout": "short\n",
  "exc": null
 },
 "sys.get_lazy_imports": {
  "example": "import sys\nsys.get_lazy_imports()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.get_lazy_imports_filter": {
  "example": "import sys\nsys.get_lazy_imports_filter()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.getdefaultencoding": {
  "example": "import sys\nsys.getdefaultencoding()",
  "stdout": "",
  "exc": null
 },
 "sys.getfilesystemencodeerrors": {
  "example": "import sys\nsys.getfilesystemencodeerrors()",
  "stdout": "",
  "exc": null
 },
 "sys.getfilesystemencoding": {
  "example": "import sys\nsys.getfilesystemencoding()",
  "stdout": "",
  "exc": null
 },
 "sys.getprofile": {
  "example": "import sys\nsys.getprofile()",
  "stdout": "",
  "exc": null
 },
 "sys.gettrace": {
  "example": "import sys\nsys.gettrace()",
  "stdout": "",
  "exc": null
 },
 "sys.hash_info.algorithm": {
  "example": "import sys\nprint(sys.hash_info.algorithm)",
  "stdout": "siphash13\n",
  "exc": null
 },
 "sys.hash_info.cutoff": {
  "example": "import sys\nprint(sys.hash_info.cutoff)",
  "stdout": "0\n",
  "exc": null
 },
 "sys.hash_info.hash_bits": {
  "example": "import sys\nprint(sys.hash_info.hash_bits)",
  "stdout": "64\n",
  "exc": null
 },
 "sys.hash_info.imag": {
  "example": "import sys\nprint(sys.hash_info.imag)",
  "stdout": "1000003\n",
  "exc": null
 },
 "sys.hash_info.inf": {
  "example": "import sys\nprint(sys.hash_info.inf)",
  "stdout": "314159\n",
  "exc": null
 },
 "sys.hash_info.nan": {
  "example": "import sys\nprint(sys.hash_info.nan)",
  "stdout": "0\n",
  "exc": null
 },
 "sys.hash_info.seed_bits": {
  "example": "import sys\nprint(sys.hash_info.seed_bits)",
  "stdout": "128\n",
  "exc": null
 },
 "sys.hash_info.width": {
  "example": "import sys\nprint(sys.hash_info.width)",
  "stdout": "64\n",
  "exc": null
 },
 "sys.hexversion": {
  "example": "import sys\nprint(sys.hexversion)",
  "stdout": "51119088\n",
  "exc": null
 },
 "sys.implementation": {
  "example": "import sys\nprint(sys.implementation)",
  "stdout": "namespace(name='cpython', cache_tag='cpython-312', version=sys.version_info(major=3, minor=12, micro=3, releaselevel='final', serial=0), hexversion=51119088, _multiarch='x86_64-linux-gnu')\n",
  "exc": null
 },
 "sys.int_info": {
  "example": "import sys\nprint(sys.int_info)",
  "stdout": "sys.int_info(bits_per_digit=30, sizeof_digit=4, default_max_str_digits=4300, str_digits_check_threshold=640)\n",
  "exc": null
 },
 "sys.int_info.bits_per_digit": {
  "example": "import sys\nprint(sys.int_info.bits_per_digit)",
  "stdout": "30\n",
  "exc": null
 },
 "sys.int_info.default_max_str_digits": {
  "example": "import sys\nprint(sys.int_info.default_max_str_digits)",
  "stdout": "4300\n",
  "exc": null
 },
 "sys.int_info.sizeof_digit": {
  "example": "import sys\nprint(sys.int_info.sizeof_digit)",
  "stdout": "4\n",
  "exc": null
 },
 "sys.int_info.str_digits_check_threshold": {
  "example": "import sys\nprint(sys.int_info.str_digits_check_threshold)",
  "stdout": "640\n",
  "exc": null
 },
 "sys.intern": {
  "example": "import sys\nsys.intern()",
  "stdout": "",
  "exc": "TypeError"
 },
 "sys.is_finalizing": {
  "example": "import sys\nsys.is_finalizing()",
  "stdout": "",
  "exc": null
 },
 "sys.last_exc": {
  "example": "import sys\nprint(sys.last_exc)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.last_traceback": {
  "example": "import sys\nprint(sys.last_traceback)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.last_type": {
  "example": "import sys\nprint(sys.last_type)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.last_value": {
  "example": "import sys\nprint(sys.last_value)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.lazy_modules": {
  "example": "import sys\nprint(sys.lazy_modules)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.platform": {
  "example": "import sys\nprint(sys.platform)",
  "stdout": "linux\n",
  "exc": null
 },
 "sys.platlibdir": {
  "example": "import sys\nprint(sys.platlibdir)",
  "stdout": "lib\n",
  "exc": null
 },
 "sys.prefix": {
  "example": "import sys\nprint(sys.prefix)",
  "stdout": "/usr\n",
  "exc": null
 },
 "sys.ps1": {
  "example": "import sys\nprint(sys.ps1)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.ps2": {
  "example": "import sys\nprint(sys.ps2)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.set_lazy_imports": {
  "example": "import sys\nsys.set_lazy_imports()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.set_lazy_imports_filter": {
  "example": "import sys\nsys.set_lazy_imports_filter()",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.stdlib_module_names": {
  "example": "import sys\nprint(len(sys.stdlib_module_names))\nprint('os' in sys.stdlib_module_names)\nprint('numpy' in sys.stdlib_module_names)",
  "stdout": "300\nTrue\nFalse\n",
  "exc": null
 },
 "sys.thread_info": {
  "example": "import sys\nprint(sys.thread_info)",
  "stdout": "sys.thread_info(name='pthread', lock='semaphore', version='NPTL 2.39')\n",
  "exc": null
 },
 "sys.thread_info.lock": {
  "example": "import sys\nprint(sys.thread_info.lock)",
  "stdout": "semaphore\n",
  "exc": null
 },
 "sys.thread_info.name": {
  "example": "import sys\nprint(sys.thread_info.name)",
  "stdout": "pthread\n",
  "exc": null
 },
 "sys.thread_info.version": {
  "example": "import sys\nprint(sys.thread_info.version)",
  "stdout": "NPTL 2.39\n",
  "exc": null
 },
 "sys.tracebacklimit": {
  "example": "import sys\nprint(sys.tracebacklimit)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sys.version": {
  "example": "import sys\nprint(sys.version)",
  "stdout": "3.12.3 (main, Aug 31 2026, 10:18:26) [GCC 13.3.0]\n",
  "exc": null
 },
 "sys.version_info": {
  "example": "import sys\nprint(sys.version_info)",
  "stdout": "sys.version_info(major=3, minor=12, micro=3, releaselevel='final', serial=0)\n",
  "exc": null
 },
 "sys.winver": {
  "example": "import sys\nprint(sys.winver)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "sysconfig._get_preferred_schemes": {
  "example": "import sysconfig\nsysconfig._get_preferred_schemes()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.get_config_h_filename": {
  "example": "import sysconfig\nsysconfig.get_config_h_filename()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.get_config_var": {
  "example": "import sysconfig\nsysconfig.get_config_var()",
  "stdout": "",
  "exc": "TypeError"
 },
 "sysconfig.get_config_vars": {
  "example": "import sysconfig\nsysconfig.get_config_vars()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.get_default_scheme": {
  "example": "import sysconfig\nsysconfig.get_default_scheme()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.get_makefile_filename": {
  "example": "import sysconfig\nsysconfig.get_makefile_filename()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.get_path": {
  "example": "import sysconfig\nsysconfig.get_path()",
  "stdout": "",
  "exc": "TypeError"
 },
 "sysconfig.get_paths": {
  "example": "import sysconfig\nsysconfig.get_paths()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.get_platform": {
  "example": "import sysconfig\nsysconfig.get_platform()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.get_preferred_scheme": {
  "example": "import sysconfig\nsysconfig.get_preferred_scheme()",
  "stdout": "",
  "exc": "TypeError"
 },
 "sysconfig.get_python_version": {
  "example": "import sysconfig\nsysconfig.get_python_version()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.get_scheme_names": {
  "example": "import sysconfig\nsysconfig.get_scheme_names()",
  "stdout": "",
  "exc": null
 },
 "sysconfig.is_python_build": {
  "example": "import sysconfig\nsysconfig.is_python_build()",
  "stdout": "",
  "exc": null
 },
 "time.CLOCK_BOOTTIME": {
  "example": "import time\nprint(time.CLOCK_BOOTTIME)",
  "stdout": "7\n",
  "exc": null
 },
 "time.CLOCK_HIGHRES": {
  "example": "import time\nprint(time.CLOCK_HIGHRES)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "time.CLOCK_MONOTONIC": {
  "example": "import time\nprint(time.CLOCK_MONOTONIC)",
  "stdout": "1\n",
  "exc": null
 },
 "time.CLOCK_MONOTONIC_RAW": {
  "example": "import time\nprint(time.CLOCK_MONOTONIC_RAW)",
  "stdout": "4\n",
  "exc": null
 },
 "time.CLOCK_MONOTONIC_RAW_APPROX": {
  "example": "import time\nprint(time.CLOCK_MONOTONIC_RAW_APPROX)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "time.CLOCK_PROCESS_CPUTIME_ID": {
  "example": "import time\nprint(time.CLOCK_PROCESS_CPUTIME_ID)",
  "stdout": "2\n",
  "exc": null
 },
 "time.CLOCK_PROF": {
  "example": "import time\nprint(time.CLOCK_PROF)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "time.CLOCK_REALTIME": {
  "example": "import time\nprint(time.CLOCK_REALTIME)",
  "stdout": "0\n",
  "exc": null
 },
 "time.CLOCK_TAI": {
  "example": "import time\nprint(time.CLOCK_TAI)",
  "stdout": "11\n",
  "exc": null
 },
 "time.CLOCK_THREAD_CPUTIME_ID": {
  "example": "import time\nprint(time.CLOCK_THREAD_CPUTIME_ID)",
  "stdout": "3\n",
  "exc": null
 },
 "time.CLOCK_UPTIME": {
  "example": "import time\nprint(time.CLOCK_UPTIME)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "time.CLOCK_UPTIME_RAW": {
  "example": "import time\nprint(time.CLOCK_UPTIME_RAW)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "time.CLOCK_UPTIME_RAW_APPROX": {
  "example": "import time\nprint(time.CLOCK_UPTIME_RAW_APPROX)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "time.get_clock_info": {
  "example": "import time\nprint(time.get_clock_info('monotonic'))",
  "stdout": "namespace(implementation='clock_gettime(CLOCK_MONOTONIC)', monotonic=True, adjustable=False, resolution=1e-09)\n",
  "exc": null
 },
 "timeit.Timer": {
  "example": "import timeit\n# timeit.Timer の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "tracemalloc.Frame": {
  "example": "import tracemalloc\n# tracemalloc.Frame の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "tracemalloc.Snapshot": {
  "example": "import tracemalloc\n# tracemalloc.Snapshot の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "tracemalloc.Statistic": {
  "example": "import tracemalloc\n# tracemalloc.Statistic の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "tracemalloc.StatisticDiff": {
  "example": "import tracemalloc\n# tracemalloc.StatisticDiff の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "tracemalloc.Trace": {
  "example": "import tracemalloc\n# tracemalloc.Trace の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "tracemalloc.Traceback": {
  "example": "import tracemalloc\n# tracemalloc.Traceback の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "types.AsyncGeneratorType": {
  "example": "from types import AsyncGeneratorType\ntry:\n    AsyncGeneratorType()\nexcept TypeError:\n    print('TypeError')",
  "stdout": "TypeError\n",
  "exc": null
 },
 "types.CoroutineType": {
  "example": "from types import CoroutineType\ntry:\n    CoroutineType()\nexcept TypeError:\n    print('TypeError')",
  "stdout": "TypeError\n",
  "exc": null
 },
 "types.DynamicClassAttribute": {
  "example": "import types\nprint(types.DynamicClassAttribute)",
  "stdout": "<class 'types.DynamicClassAttribute'>\n",
  "exc": null
 },
 "types.EllipsisType": {
  "example": "import types\nprint(type(Ellipsis) is types.EllipsisType)",
  "stdout": "True\n",
  "exc": null
 },
 "types.GeneratorType": {
  "example": "from types import GeneratorType\ntry:\n    GeneratorType()\nexcept TypeError:\n    print('TypeError')",
  "stdout": "TypeError\n",
  "exc": null
 },
 "types.NotImplementedType": {
  "example": "import types\nprint(type(NotImplemented) is types.NotImplementedType)",
  "stdout": "True\n",
  "exc": null
 },
 "typing.Generic": {
  "example": "import typing\nprint(typing.Generic)",
  "stdout": "<class 'typing.Generic'>\n",
  "exc": null
 },
 "typing.Protocol": {
  "example": "import typing\nprint(typing.Protocol)",
  "stdout": "<class 'typing.Protocol'>\n",
  "exc": null
 },
 "unittest.mock.AsyncMock": {
  "example": "import unittest.mock\n# unittest.mock.AsyncMock の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "unittest.mock.PropertyMock": {
  "example": "import unittest.mock\n# unittest.mock.PropertyMock の代表的な使い方（公式ドキュメント参照）",
  "stdout": "",
  "exc": null
 },
 "xml.dom.Node": {
  "example": "import xml.dom",
  "stdout": "",
  "exc": null
 },
 "zipfile.ZipInfo.CRC": {
  "example": "from zipfile import ZipInfo\nz = ZipInfo(\"a.txt\")\nprint(z.CRC)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "zipfile.ZipInfo.header_offset": {
  "example": "from zipfile import ZipInfo\nz = ZipInfo(\"a.txt\")\nprint(z.header_offset)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "zlib.ZLIBNG_VERSION": {
  "example": "import zlib\nprint(zlib.ZLIBNG_VERSION)",
  "stdout": "",
  "exc": "AttributeError"
 },
 "zlib.ZLIB_RUNTIME_VERSION": {
  "example": "import zlib\nprint(zlib.ZLIB_RUNTIME_VERSION)",
  "stdout": "1.3\n",
  "exc": null
 },
 "zlib.ZLIB_VERSION": {
  "example": "import zlib\nprint(zlib.ZLIB_VERSION)",
  "stdout": "1.3\n",
  "exc": null
 },
 "zlib.adler32_combine": {
  "example": "import zlib\nprint(zlib.adler32_combine(zlib.adler32(b\"ab\"), zlib.adler32(b\"c\"), 1))",
  "stdout": "",
  "exc": "AttributeError"
 },
 "zlib.crc32_combine": {
  "example": "import zlib\nprint(zlib.crc32_combine(zlib.crc32(b\"ab\"), zlib.crc32(b\"c\"), 1))",
  "stdout": "",
  "exc": "AttributeError"
 },
 "zoneinfo.ZoneInfo.clear_cache": {
  "example": "import zoneinfo\nzoneinfo.ZoneInfo.clear_cache()",
  "stdout": "",
  "exc": null
 }
};
