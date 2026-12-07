/* 収束判定ラウンド第7試行 PYREF-B レーン（CONV-R8-PYREF-B）の回帰テスト。
 * 「エラーだけを発生させる登録」（スタブ）の実在漏れ家族の全数走査で発見し、
 * 実 CPython 3.12.3 の実走で裏付けた欠陥の是正を固定する。
 * - D1: unittest の 3.14 追加メソッド4件（assertHasAttr 等）が項目 unsupported
 *   なのに未確定値を返して黙って通っていた → 未対応として停止。
 * - D2: 項目 unsupported なのに unverifiedFn（未確定値を返す）だった登録6件
 *   （typing の evaluate_* 5件、inspect.Signature.format、
 *   traceback.TracebackException.msg）→ 未対応として停止。
 * - D3: ast.AST._field_types は項目の注意書き自体が「アクセスすると
 *   AttributeError」と明記するのに未確定値を返していた → 登録を除去。
 * - D4: 項目の無い属性漏れ5件（argparse.Action.container の値捏造
 *   （所有グループでなく None を返し、直接生成でも解決）、
 *   csv.DictWriter.dialect、csv 方言クラス相当値の strict、
 *   logging.LogRecord の message／asctime（format 前）、
 *   バイナリファイルの encoding／errors／newlines、
 *   typing.TypeVarTuple の __bound__／__constraints__ と bound 受理）。
 * 変異スイープ（演算子拡張＋第6試行家族の兄弟探し）で発見した2件も固定：
 * - M1: stringprep の実装済み in_table_* が不正引数で False を返していた
 *   （第6試行の是正が in_table_c11 の例外にならない挙動を一般化しすぎ）。
 *   Lib/stringprep.py の定義どおり ord()／category() の検証へ是正。
 * - M2: array の typecode 検証が実物とずれていた（複数文字・非文字列でも
 *   ValueError「bad typecode」を返した。実物は TypeError
 *   「array() argument 1 must be a unicode character, …」で、未知の
 *   1文字だけが ValueError）。
 * あわせて保持確認（開示済み presence 型・宣言済みの未対応停止）が
 * 壊れていないことも固定する。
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
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

async function expectStop(code) {
  const r = await runApp(code);
  assert.ok(r.raw.startsWith('未対応'), `未対応で停止するはず: ${code} → ${r.raw || r.out}`);
}
async function expectExc(code, exc) {
  const r = await runApp(code);
  assert.equal(r.exc, exc, `${code} → ${r.raw || r.out}`);
}
async function expectOut(code, out) {
  const r = await runApp(code);
  assert.equal(r.exc, null, `${code} → ${r.raw}`);
  assert.equal(r.out, out, code);
}

/* ---------------- D1: unittest 3.14 追加メソッド ---------------- */

for (const [name, call] of [
  ['assertHasAttr', "c.assertHasAttr(c, 'x')"],
  ['assertNotHasAttr', "c.assertNotHasAttr(c, 'x')"],
  ['assertIsSubclass', 'c.assertIsSubclass(int, object)'],
  ['assertNotIsSubclass', 'c.assertNotIsSubclass(int, object)'],
]) {
  test(`D1 unittest.TestCase.${name} は未対応で停止する`, async () => {
    await expectStop(`import unittest\nc = unittest.TestCase()\n${call}`);
  });
}
test('D1 既存の assert 系は従来どおり動く', async () => {
  await expectOut("import unittest\nc = unittest.TestCase()\nc.assertEqual(1, 1)\nprint('ok')", 'ok');
});

/* ---------------- D2: unverifiedFn → 未対応停止 ---------------- */

for (const [name, code] of [
  ['typing.TypeVar.evaluate_default', "import typing\nT = typing.TypeVar('T')\nT.evaluate_default()"],
  ['typing.TypeVar.evaluate_bound', "import typing\nT = typing.TypeVar('T', bound=int)\nT.evaluate_bound()"],
  ['typing.TypeVar.evaluate_constraints', "import typing\nT = typing.TypeVar('T', int, str)\nT.evaluate_constraints()"],
  ['typing.ParamSpec.evaluate_default', "import typing\nP = typing.ParamSpec('P')\nP.evaluate_default()"],
  ['typing.TypeAliasType.evaluate_value', "import typing\nA = typing.TypeAliasType('A', int)\nA.evaluate_value()"],
  ['inspect.Signature.format', 'import inspect\ninspect.Signature.format(inspect.Signature([]))'],
  ['traceback.TracebackException.msg', "import traceback\ntry:\n    raise ValueError('x')\nexcept ValueError as e:\n    te = traceback.TracebackException(type(e), e, e.__traceback__)\n    print(te.msg)"],
]) {
  test(`D2 ${name} は未対応で停止する`, async () => { await expectStop(code); });
}

/* ---------------- D3: ast.AST._field_types ---------------- */

test('D3 ast.BinOp._field_types は AttributeError（項目の注意書きどおり）', async () => {
  await expectExc("import ast\nprint(ast.BinOp._field_types)", 'AttributeError');
  await expectOut("import ast\nprint(hasattr(ast.BinOp, '_field_types'))", 'False');
  await expectOut("import ast\nprint(ast.BinOp._fields)", "('left', 'op', 'right')");
});

/* ---------------- D4a: argparse.Action.container ---------------- */
/* 実 CPython 3.12.3 実測：container はクラス属性ではなく、add_argument
 * 経由で生成されたアクションに所有グループが書き込まれるインスタンス
 * 属性。旧実装は無条件に None を返し（実在の値ではない）、直接生成した
 * Action でも解決してしまっていた。 */

test('D4a argparse.Action.container は所有グループを返し、直接生成では無い', async () => {
  await expectOut("import argparse\np = argparse.ArgumentParser()\na = p.add_argument('x')\nprint(type(a.container).__name__)", '_ArgumentGroup');
  await expectOut("import argparse\np = argparse.ArgumentParser()\na1 = p.add_argument('x')\na2 = p.add_argument('y')\nprint(a1.container is a2.container)", 'True');
  await expectOut("import argparse\np = argparse.ArgumentParser()\ng = p.add_argument_group('g')\na = g.add_argument('y')\nprint(a.container is g)", 'True');
  await expectOut("import argparse\na = argparse.Action(['-x'], 'x')\nprint(hasattr(a, 'container'))", 'False');
  await expectOut("import argparse\np = argparse.ArgumentParser()\na = p.add_argument('x')\nprint(a.dest)", 'x');
});

/* ---------------- D4b: csv ---------------- */

test('D4b csv.DictWriter に dialect は無い（DictReader／writer にはある）', async () => {
  await expectOut("import csv, io\nw = csv.DictWriter(io.StringIO(), ['a'])\nprint(hasattr(w, 'dialect'))", 'False');
  await expectOut("import csv, io\nr = csv.DictReader(io.StringIO('a\\n1'))\nprint(r.dialect.delimiter)", ',');
  await expectOut("import csv, io\nw = csv.writer(io.StringIO())\nprint(w.dialect.delimiter)", ',');
});
test('D4b csv の方言クラスコンストラクタ値に strict は無い（_csv 相当値にはある）', async () => {
  await expectOut("import csv\nprint(hasattr(csv.excel(), 'strict'))", 'False');
  await expectExc("import csv\nprint(csv.excel().strict)", 'AttributeError');
  // get_dialect の戻りは実 CPython では _csv.Dialect インスタンスで strict を持つ
  await expectOut("import csv\nprint(csv.get_dialect('excel').strict)", 'False');
  await expectOut("import csv, io\nr = csv.reader(io.StringIO('a'))\nprint(r.dialect.strict)", 'False');
  await expectOut('import csv\nprint(csv.excel.delimiter)', ',');
});

/* ---------------- D4c: logging.LogRecord ---------------- */

test('D4c LogRecord の message／asctime は format 前は AttributeError、format 後は引ける', async () => {
  const mk = "import logging\nr = logging.LogRecord('n', 20, 'p.py', 1, 'msg A', (), None)\n";
  await expectOut(mk + "print(hasattr(r, 'message'))", 'False');
  await expectExc(mk + 'print(r.asctime)', 'AttributeError');
  await expectOut(mk + "f = logging.Formatter('%(message)s')\nf.format(r)\nprint(r.message)", 'msg A');
  await expectOut(mk + "print(r.getMessage())", 'msg A');
});

/* ---------------- D4d: バイナリファイルの encoding 等 ---------------- */

test('D4d バイナリファイルに encoding／errors／newlines は無い（テキストにはある）', async () => {
  await expectOut("import tempfile\nf = tempfile.TemporaryFile()\nprint(hasattr(f, 'encoding'))", 'False');
  await expectExc("import tempfile\nf = tempfile.TemporaryFile()\nprint(f.errors)", 'AttributeError');
  await expectExc("import tempfile\nf = tempfile.TemporaryFile()\nprint(f.newlines)", 'AttributeError');
  await expectOut("import tempfile\nf = tempfile.TemporaryFile(mode='w+', encoding='utf-8')\nprint(f.encoding)", 'utf-8');
  await expectOut("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=10, mode='wb')\nprint(hasattr(f, 'encoding'))", 'False');
});

/* ---------------- D4e: TypeVarTuple ---------------- */

test('D4e TypeVarTuple に __bound__／__constraints__ は無い（TypeVar にはある）', async () => {
  await expectOut("import typing\nTs = typing.TypeVarTuple('Ts')\nprint(hasattr(Ts, '__bound__'))", 'False');
  await expectOut("import typing\nTs = typing.TypeVarTuple('Ts')\nprint(hasattr(Ts, '__constraints__'))", 'False');
  await expectOut("import typing\nT = typing.TypeVar('T', bound=int)\nprint(T.__bound__ is not None)", 'True');
});
test('D4e TypeVarTuple は bound／位置引数を受け付けない（分散 kwargs は保持）', async () => {
  await expectExc("import typing\ntyping.TypeVarTuple('Ts', bound=int)", 'TypeError');
  await expectExc("import typing\ntyping.TypeVarTuple('Ts', int)", 'TypeError');
  await expectOut("import typing\nTs = typing.TypeVarTuple('Ts', covariant=True)\nprint(Ts.__covariant__)", 'True');
});

/* ---------------- M1: stringprep in_table_* の引数検証 ---------------- */
/* Lib/stringprep.py の定義どおり：ord() 経由（b1 等）は長さ1の bytes も
 * 受理し、それ以外は TypeError。category() 経由（c12 等）は1文字の文字列
 * 以外 TypeError。c11 は比較のみで例外にならない。第6試行の是正が c11 の
 * 挙動を全関数へ一般化していた残り。 */

test('M1 stringprep in_table_b1 は ord() と同じ引数検証をする', async () => {
  await expectOut("import stringprep\nprint(stringprep.in_table_b1('a'))", 'False');
  await expectOut("import stringprep\nprint(stringprep.in_table_b1(b'a'))", 'False');
  await expectExc("import stringprep\nstringprep.in_table_b1(1)", 'TypeError');
  await expectExc("import stringprep\nstringprep.in_table_b1('ab')", 'TypeError');
  await expectExc("import stringprep\nstringprep.in_table_b1('')", 'TypeError');
  await expectExc("import stringprep\nstringprep.in_table_b1(None)", 'TypeError');
});
test('M1 stringprep in_table_c12／c11_c12 は category() と同じ引数検証をする', async () => {
  await expectOut("import stringprep\nprint(stringprep.in_table_c12('\\u00a0'))", 'True');
  await expectExc("import stringprep\nstringprep.in_table_c12(1)", 'TypeError');
  await expectExc("import stringprep\nstringprep.in_table_c12(b'a')", 'TypeError');
  await expectExc("import stringprep\nstringprep.in_table_c11_c12('ab')", 'TypeError');
});
test('M1 stringprep in_table_c11 はどんな引数でも例外にならない', async () => {
  await expectOut("import stringprep\nprint(stringprep.in_table_c11(' '))", 'True');
  await expectOut("import stringprep\nprint(stringprep.in_table_c11(1))", 'False');
  await expectOut("import stringprep\nprint(stringprep.in_table_c11(None))", 'False');
  await expectOut("import stringprep\nprint(stringprep.in_table_c11('ab'))", 'False');
});
test('M1 stringprep in_table_c21 は ord→category の順で倒れる', async () => {
  await expectOut("import stringprep\nprint(stringprep.in_table_c21('\\x01'))", 'True');
  await expectExc("import stringprep\nstringprep.in_table_c21('ab')", 'TypeError');
  await expectExc("import stringprep\nstringprep.in_table_c21(b'a')", 'TypeError');
});

/* ---------------- M2: array の bad typecode ---------------- */

test('M2 array の typecode 検証は実物どおり（長さ≠1は TypeError、未知の1文字は ValueError）', async () => {
  await expectExc("import array\narray.array('ix')", 'TypeError');
  await expectExc("import array\narray.array('')", 'TypeError');
  await expectExc("import array\narray.array(1)", 'TypeError');
  await expectExc("import array\narray.array('z')", 'ValueError');
  await expectOut("import array\nprint(array.array('i', [1, 2]))", "array('i', [1, 2])");
});

/* ---------------- 保持確認 ---------------- */

test('保持: 開示済み presence 型は従来どおり解決する', async () => {
  await expectOut("import queue\nq = queue.Queue()\nq.shutdown()\nprint(q.is_shutdown)", 'True');
  await expectOut('import fractions\nprint(fractions.Fraction.from_number(1.5))', '3/2');
  await expectOut("import array\na = array.array('i', [1])\na.clear()\nprint(len(a))", '0');
  await expectOut("import typing\nTs = typing.TypeVarTuple('Ts')\nprint(Ts.__covariant__)", 'False');
});
test('保持: 項目 unsupported の呼び出しは宣言済み機構として未対応で停止する', async () => {
  await expectStop("import pathlib\np = pathlib.Path('a.txt')\np.copy('b.txt')");
  await expectStop("import decimal\ndecimal.Decimal.from_number(1.5)");
});
test('保持: SpooledTemporaryFile.peek は全表面で解決しない（バッチ49裁定）', async () => {
  await expectOut("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=10)\nprint(hasattr(f, 'peek'))", 'False');
});
