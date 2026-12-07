/* 収束判定ラウンド第8試行 PYREF-B レーン（CONV-R9-PYREF-B）の回帰テスト。
 * 実 CPython 3.12.3 の実走で裏付けた欠陥の是正を固定する。
 * - F1: 項目が未対応なのに unverifiedFn／unverifiedClass（未確定値を返す）で
 *   登録されていた 109 件（inspect 43、traceback 22、typing 8、warnings 7、
 *   functools 6、doctest 10、code 2、codeop 1、csv 2、locale 1、time 1、
 *   tokenize 2、debugtools 1、io 2、pkgutil 1）をレーンは一括で未対応停止へ
 *   変換した。バッチ51統合裁定8で RG-730(c)(iii) の線引きを再適用し、
 *   CPython 3.12.3 に実在する名前のプレースホルダ登録 101 件は従来の意味論
 *   （完走＋未確定値）へ復元、3.12.3 に存在しない名前 8 件（warnings.deprecated、
 *   typing.evaluate_forward_ref／get_protocol_members／is_protocol、
 *   inspect.ispackage、pdb.set_default_backend、io.Reader／io.Writer）は
 *   名指し停止を維持した（存在しない名前は未確定値でも解決してはならない）。
 * - F2: 実物に存在しないモジュール定数 15 件の登録を削除（binascii の
 *   *_ALPHABET 10 件、decimal.IEEE_CONTEXT_MAX_BITS／SPEC_VERSION、
 *   configparser.UNNAMED_SECTION、dis.hasjump、sys._jit）。
 *   decimal.IEEE_CONTEXT_MAX_BITS は具体値 512 の捏造だった。
 * - 例外属性の付着漏れ家族：tarfile の FilterError 系は tarinfo を、
 *   configparser の例外群は section／option／source／lineno 等を、
 *   SystemExit は code を、StopIteration は value を保持する（実物意味論）。
 * - configparser の strict 重複検査は呼び出し単位（実物の elements_added）：
 *   別呼び出しの既存節・オプションはマージされエラーにならない。
 * - CacheInfo（namedtuple）に _fields／_asdict／_replace／_make／
 *   _field_defaults／__match_args__ を追加（逆方向の実在漏れ）。
 * - C-14: argparse.Namespace／optparse.Values の dest 解決をインスタンス
 *   保持値からの attrFallback に変更し、実行跨ぎ・インスタンス跨ぎの
 *   残留（未登録 dest が None で実在して見える）を是正。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';

const py = getDefinition('python');

async function runApp(code) {
  await loadAdvanced(py);
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : (p.error ? 'STOP' : null), raw: p.error ? p.error.message : '' };
}

async function expectStop(code) {
  const r = await runApp(code);
  assert.ok(r.raw.startsWith('未対応'), `未対応で停止するはず: ${code} → ${r.raw || r.out}`);
}
async function expectOut(code, expected) {
  const r = await runApp(code);
  assert.equal(r.exc, null, `例外なく完走するはず: ${code} → ${r.raw}`);
  assert.equal(r.out, expected, `出力が実物と一致するはず: ${code}`);
}

async function expectComplete(code) {
  const r = await runApp(code);
  assert.equal(r.exc, null, `例外なく完走するはず: ${code} → ${r.raw}`);
  return r;
}
async function expectUnk(code) {
  const r = await expectComplete(code);
  assert.ok(r.out.includes('実行時に決まる'), `未確定値が表示されるはず: ${code} → ${r.out}`);
}

/* ---------- F1（裁定8）: 実在する名前のプレースホルダは完走＋未確定値 ---------- */
test('F1 inspect: 実在する内省関数は未確定値で完走する（RG-730 の族）', async () => {
  await expectUnk('import inspect\nprint(inspect.signature(len))');
  await expectUnk('import inspect\nprint(inspect.getmembers(1))');
  await expectUnk('import inspect\nprint(inspect.Signature.from_callable(len))');
  await expectUnk('import inspect\nprint(inspect.stack())');
});
test('F1 traceback: 実在する関数は未確定値で完走する', async () => {
  /* バッチ105 A2（G01-PYI2-08 是正）：例外の無い文脈の format_exc は
   * 実物どおり 'NoneType: None\n' に確定するため未確定ピンを外した */
  await expectComplete('import traceback\nprint(traceback.format_exc())');
  await expectComplete('import traceback\ntraceback.print_exc()');
  await expectUnk('import traceback\nprint(traceback.extract_stack())');
});
test('F1 warnings/typing: 実在する関数は未確定値で完走する', async () => {
  await expectComplete("import warnings\nwarnings.warn('x')");
  await expectComplete("import warnings\nwarnings.simplefilter('always')");
  await expectUnk('import typing\nprint(typing.get_type_hints(object))');
});
test('F1 functools: デコレータとクラスは未確定値で完走する', async () => {
  await expectUnk('import functools\nprint(functools.total_ordering(int))');
  await expectUnk('import functools\nprint(functools.partialmethod(len))');
  await expectUnk('import functools\nprint(functools.cached_property(len))');
});
test('F1 doctest/code/tokenize/csv/locale/time/pkgutil: 未確定値で完走する', async () => {
  await expectUnk('import doctest\nprint(doctest.testmod())');
  await expectUnk('import doctest\nprint(doctest.DocTestSuite())');
  await expectUnk("import code\nprint(code.compile_command('x = 1'))");
  await expectUnk("import codeop\nprint(codeop.compile_command('x'))");
  await expectUnk('import tokenize\nprint(tokenize.tokenize(None))');
  await expectUnk('import csv\ns = csv.Sniffer()\nprint(s.sniff("a,b"))');
  await expectUnk("import locale\nprint(locale.normalize('en_US'))");
  await expectUnk('import time\nprint(time.pthread_getcpuclockid(1))');
  await expectComplete('import pkgutil\nprint(pkgutil.ModuleInfo(1, 2, 3))');
});

/* ---------- F1（裁定8）: 3.12.3 に存在しない名前は名指し停止を維持 ---------- */
test('F1 存在しない名前: 未対応で停止する（存在の捏造をしない）', async () => {
  await expectStop("import warnings\nprint(warnings.deprecated('x'))");
  await expectStop('import typing\nprint(typing.is_protocol(object))');
  await expectStop('import typing\nprint(typing.get_protocol_members(object))');
  await expectStop("import typing\nprint(typing.evaluate_forward_ref('x'))");
  await expectStop('import inspect\nprint(inspect.ispackage(len))');
  await expectStop("import pdb\npdb.set_default_backend('x')");
  await expectStop('import io\nprint(io.Reader())');
  await expectStop('import io\nprint(io.Writer())');
});

/* ---------- F2: 実物に無い定数は登録されず AttributeError ---------- */
test('F2 実在しないモジュール定数は hasattr が False で読み取りは AttributeError', async () => {
  await expectOut(
    'import binascii, decimal, configparser, dis, sys\n' +
    'print(hasattr(binascii, "BASE64_ALPHABET"), hasattr(decimal, "IEEE_CONTEXT_MAX_BITS"), hasattr(decimal, "SPEC_VERSION"), hasattr(configparser, "UNNAMED_SECTION"), hasattr(dis, "hasjump"), hasattr(sys, "_jit"))',
    'False False False False False False');
  await expectOut(
    'import decimal\ntry:\n    decimal.IEEE_CONTEXT_MAX_BITS\n    print("resolved")\nexcept AttributeError:\n    print("attrerr")',
    'attrerr');
});

/* ---------- 例外属性の付着 ---------- */
test('tarfile: FilterError 系の例外は tarinfo を保持する', async () => {
  await expectOut(
    "import tarfile\nti = tarfile.TarInfo('../evil')\ntry:\n    tarfile.data_filter(ti, '/dest')\nexcept tarfile.FilterError as e:\n    print(type(e).__name__, e.tarinfo.name, e.tarinfo is ti)",
    'OutsideDestinationError ../evil True');
  await expectOut(
    "import tarfile\nti = tarfile.TarInfo('dev0')\nti.type = tarfile.FIFOTYPE\ntry:\n    tarfile.data_filter(ti, '/dest')\nexcept tarfile.FilterError as e:\n    print(type(e).__name__, e.tarinfo.name)",
    'SpecialFileError dev0');
  await expectOut(
    "import tarfile\nti = tarfile.TarInfo('ln')\nti.type = tarfile.SYMTYPE\nti.linkname = '/etc/passwd'\ntry:\n    tarfile.data_filter(ti, '/dest')\nexcept tarfile.FilterError as e:\n    print(type(e).__name__, e.tarinfo.name)",
    'AbsoluteLinkError ln');
});
test('SystemExit.code と StopIteration.value は args から導出される', async () => {
  await expectOut('try:\n    raise SystemExit(3)\nexcept SystemExit as e:\n    print(e.code)', '3');
  await expectOut('try:\n    raise SystemExit\nexcept SystemExit as e:\n    print(e.code)', 'None');
  await expectOut('try:\n    raise SystemExit(1, 2)\nexcept SystemExit as e:\n    print(e.code)', '(1, 2)');
  await expectOut("import sys\ntry:\n    sys.exit('bye')\nexcept SystemExit as e:\n    print(e.code)", 'bye');
  await expectOut("try:\n    raise StopIteration(5)\nexcept StopIteration as e:\n    print(e.value)", '5');
  await expectOut('try:\n    raise StopIteration\nexcept StopIteration as e:\n    print(e.value)', 'None');
});
test('argparse のエラー終了は SystemExit.code=2 を保持する', async () => {
  await expectOut(
    "import argparse\np = argparse.ArgumentParser()\ntry:\n    p.parse_args(['--nope'])\nexcept SystemExit as e:\n    print(e.code)",
    '2');
});

/* ---------- configparser ---------- */
test('configparser: 例外が section／option／source／lineno を保持する', async () => {
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ntry:\n    cp.get('nope', 'x')\nexcept configparser.NoSectionError as e:\n    print(e.section)",
    'nope');
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ncp.read_string('[s]\\na=1\\n')\ntry:\n    cp.get('s', 'ZZ')\nexcept configparser.NoOptionError as e:\n    print(e.section, e.option)",
    's zz');
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ntry:\n    cp.read_string('[s]\\na=1\\na=2\\n')\nexcept configparser.DuplicateOptionError as e:\n    print(e.section, e.option, e.source, e.lineno)",
    's a <string> 3');
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ntry:\n    cp.read_string('a=1\\n')\nexcept configparser.MissingSectionHeaderError as e:\n    print(e.source, e.lineno, repr(e.line))",
    "<string> 1 'a=1\\n'");
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ncp.read_string('[s]\\na=%(missing)s\\n')\ntry:\n    cp.get('s', 'a')\nexcept configparser.InterpolationMissingOptionError as e:\n    print(e.section, e.option, e.reference)",
    's a missing');
});
test('configparser: strict 重複検査は呼び出し単位（別呼び出しはマージ）', async () => {
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ncp.read_string('[s]\\na=1\\n')\ncp.read_string('[s]\\nb=2\\n')\nprint(cp.get('s', 'a'), cp.get('s', 'b'))",
    '1 2');
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ncp.read_string('[s]\\na=1\\n')\ncp.read_dict({'s': {'a': '2'}})\nprint(cp.get('s', 'a'))",
    '2');
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ncp.read_dict({'s': {'a': '1'}})\ncp.read_dict({'s': {'a': '2'}})\nprint(cp.get('s', 'a'))",
    '2');
  // 同一呼び出し内の xform 衝突は実物どおり送出される
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ntry:\n    cp.read_dict({'s': {'A': '1', 'a': '2'}})\n    print('no-raise')\nexcept configparser.DuplicateOptionError as e:\n    print('dup', e.section, e.option, e.source, e.lineno)",
    'dup s a <dict> None');
  await expectOut(
    "import configparser\ncp = configparser.ConfigParser()\ntry:\n    cp.read_string('[s]\\nx=1\\n[s]\\ny=2\\n')\n    print('no-raise')\nexcept configparser.DuplicateSectionError as e:\n    print('dupsec', e.section, e.source, e.lineno)",
    'dupsec s <string> 3');
});

/* ---------- CacheInfo ---------- */
test('CacheInfo: namedtuple の面（_fields／_asdict／_replace／_make）が実在する', async () => {
  const pre = "import functools\n@functools.lru_cache(maxsize=None)\ndef f(x):\n    return x\nf(1)\nci = f.cache_info()\n";
  await expectOut(pre + 'print(ci._fields)', "('hits', 'misses', 'maxsize', 'currsize')");
  await expectOut(pre + 'print(ci._asdict())', "{'hits': 0, 'misses': 1, 'maxsize': None, 'currsize': 1}");
  await expectOut(pre + 'print(ci._replace(hits=9).hits)', '9');
  await expectOut(pre + 'print(type(ci)._make([1, 2, None, 3]))', 'CacheInfo(hits=1, misses=2, maxsize=None, currsize=3)');
  await expectOut(pre + 'print(ci._field_defaults)', '{}');
});

/* ---------- C-14 ---------- */
test('C-14 argparse/optparse: dest はインスタンス内に閉じ、実行を跨がない', async () => {
  await expectOut(
    "import argparse\np = argparse.ArgumentParser()\np.add_argument('--qq', dest='qq_token')\nns = p.parse_args(['--qq', 'v'])\nprint(ns.qq_token)",
    'v');
  // 同一実行内の別パーサの Namespace に dest が漏れない
  await expectOut(
    "import argparse\np1 = argparse.ArgumentParser()\np1.add_argument('--qq', dest='qq_token')\np1.parse_args(['--qq', 'v'])\np2 = argparse.ArgumentParser()\nns2 = p2.parse_args([])\nprint(hasattr(ns2, 'qq_token'))",
    'False');
  await expectOut(
    "import optparse\np = optparse.OptionParser()\np.add_option('--zz', dest='zz_token')\n(opts, a) = p.parse_args(['--zz', 'v'])\nprint(opts.zz_token)",
    'v');
  await expectOut(
    "import optparse\np1 = optparse.OptionParser()\np1.add_option('--zz', dest='zz_token')\np1.parse_args(['--zz', 'v'])\np2 = optparse.OptionParser()\n(opts2, a2) = p2.parse_args([])\nprint(hasattr(opts2, 'zz_token'))",
    'False');
});
test('C-14 実行跨ぎ: 前の simulate の dest が次の simulate に残らない', async () => {
  await runApp("import argparse\np = argparse.ArgumentParser()\np.add_argument('--qq', dest='qq_token')\np.parse_args(['--qq', 'v'])");
  await expectOut(
    "import argparse\np = argparse.ArgumentParser()\nns = p.parse_args([])\nprint(hasattr(ns, 'qq_token'))",
    'False');
  await runApp("import optparse\np = optparse.OptionParser()\np.add_option('--zz', dest='zz_token')\np.parse_args(['--zz', 'v'])");
  await expectOut(
    "import optparse\np = optparse.OptionParser()\n(opts, a) = p.parse_args([])\nprint(hasattr(opts, 'zz_token'))",
    'False');
});
