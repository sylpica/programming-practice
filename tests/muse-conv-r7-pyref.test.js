/* 収束判定ラウンド第6試行 PY-REF レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）の実走と公式ドキュメントで裏付け、その実態に固定する。
 * - R7-V（版ゲート家族）：モデル対象の CPython 3.12.3 に存在しない後発バージョン
 *   追加の名前が、開示が版タグ止まりのまま対応として実装され実値を返していた
 *   15件を未対応へ反転し実装登録を除去（pathlib full_match／from_uri の
 *   修正バッチ47裁定と同じ扱い）。内訳：base64.z85 系（3.13。当時の項目文面の
 *   「3.15 で追加」は誤記で説明文も訂正）、glob.translate（3.13）、math.fma
 *   （3.13）、math.fmax／fmin／signbit／isnormal／issubnormal（3.15）、
 *   fnmatch.filterfalse（3.14）、IPv4Address.ipv6_mapped（3.13）、
 *   xml.is_valid_name／is_valid_text（3.15）、re.prefixmatch／Pattern.prefixmatch
 *   （3.15）。非呼び出しの presence 型は caution の不在明記を強化して維持。
 * - 合併型と GenericAlias の混成：list[int] | str 等が虚偽の TypeError だった。
 * - typing エイリアスの | 演算：Annotated[int, 5] | str 等が TypeError だった。
 * - SpooledTemporaryFile.peek：第5試行是正は呼び出し経路のみで、属性アクセス
 *   （hasattr／getattr）が実物と食い違っていた。attrs 側にも raising スタブを配置。
 * - 裸の typing エイリアス呼び出し：委譲できる5件（Deque／DefaultDict／Counter／
 *   OrderedDict／ChainMap）まで一律 TypeError だった。あわせてモジュール属性
 *   経由の呼び出しが「定数」扱いで弾かれていたエンジン側の経路も委譲に是正。
 * - urllib の結果クラス（SplitResult 等）に _fields／_make／_replace が欠落。
 * - ast の type_comment：CPython ではクラス既定値 None を持つのに未設定で
 *   AttributeError になっていた（Constant.kind と同種の既定値）。
 * - 文面の虚偽2件：inspect.BufferFlags は 3.12 追加（「3.13 以降」は誤り）、
 *   textwrap.TextWrapper.tabsize は 3.12.3 に実在（caution の版帰属が誤り）。
 * - 変異スイープ（例題の数値・文字列リテラルを変異させ実物と突合）で発見した
 *   忠実度欠陥3件：str／bytes.center の CPython パリティ規則の欠落、
 *   binascii.a2b_base64 非厳密モードのパディング状態機械の相違、
 *   stringprep.in_table_* が不正引数で虚偽の TypeError を投げていた点。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus, itemStatus } from '../js/core/catalog.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

/* ---------------- R7-V：版ゲート家族の反転 ---------------- */

const FLIPPED = [
  ['base64.z85encode', "import base64\nbase64.z85encode(b'abcd')"],
  ['base64.z85decode', "import base64\nbase64.z85decode('HelloWorld')"],
  ['glob.translate', "import glob\nglob.translate('*.py', seps='/')"],
  ['math.fma', 'import math\nmath.fma(2, 3, 4)'],
  ['math.fmax', 'import math\nmath.fmax(1, 2)'],
  ['math.fmin', 'import math\nmath.fmin(1, 2)'],
  ['math.signbit', 'import math\nmath.signbit(-1.0)'],
  ['math.isnormal', 'import math\nmath.isnormal(1.0)'],
  ['math.issubnormal', 'import math\nmath.issubnormal(1.0)'],
  ['fnmatch.filterfalse', "import fnmatch\nfnmatch.filterfalse(['a'], ['*.py'])"],
  ['ipaddress.IPv4Address.ipv6_mapped', "import ipaddress\nipaddress.IPv4Address('1.2.3.4').ipv6_mapped"],
  ['xml.is_valid_name', "import xml\nxml.is_valid_name('a')"],
  ['xml.is_valid_text', "import xml\nxml.is_valid_text('a')"],
  ['re.prefixmatch', "import re\nre.prefixmatch('a', 'abc')"],
  ['re.Pattern.prefixmatch', "import re\nre.compile('a').prefixmatch('abc')"],
];

test('R7-V 反転15件：項目は未対応で、実物どおり AttributeError になる', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  for (const [name, code] of FLIPPED) {
    const it = merged.reference.find((x) => x.name === name);
    assert.ok(it, name + ' の項目がある');
    assert.equal(itemStatus(it), 'unsupported', name);
    assert.ok((it.caution || '').includes('存在しないため'), name + ' の caution に不在の明記');
    const r = await runApp(code);
    assert.equal(r.exc, 'AttributeError', name + ' は実 3.12.3 に不在なので AttributeError: ' + r.raw);
    const ex = await runApp(it.example);
    assert.equal(ex.exc, 'AttributeError', name + ' の例題も AttributeError: ' + ex.raw);
  }
});

test('R7-V z85：説明文の版誤記（3.15）を訂正し 3.13 追加と明記', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const it = merged.reference.find((x) => x.name === 'base64.z85encode');
  assert.ok(it.description.includes('3.13'), '説明に 3.13 追加の明記');
});

test('R7-V caution 強化群：presence 型は対応のまま不在が明記される', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  for (const name of ['typing.NoDefault', 'typing.ReadOnly', 'typing.TypeIs', 'uuid.uuid7', 'functools.Placeholder', 'inspect.CO_METHOD', 'symtable.SymbolTableType']) {
    const it = merged.reference.find((x) => x.name === name);
    assert.ok(it, name);
    assert.equal(itemStatus(it), 'supported', name + ' は維持（対応）');
    assert.ok((it.caution || '').includes('存在しません'), name + ' の caution に不在の明記');
  }
});

test('R7 文面是正：BufferFlags は 3.12 追加、tabsize は 3.12.3 に実在', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const bf = merged.reference.find((x) => x.name === 'inspect.BufferFlags');
  assert.ok(bf);
  assert.ok(!bf.description.includes('3.13 以降'), 'BufferFlags の説明から誤った版表記が除去されている');
  const tw = merged.reference.find((x) => x.name === 'textwrap.TextWrapper.tabsize');
  assert.ok(tw);
  assert.ok(!(tw.caution || '').includes('3.13 以降の属性'), 'tabsize の caution から誤った版帰属が除去されている');
});

test('R7 件数：F-02 Python 内訳は 11,170＝4,956／6,014／200（バッチ60の inspect 3型14件新設で +14、バッチ61の inspect 関数2件（unsupported）新設で総数 +2／未対応 +2）', async () => {
  // 収束R9 CATALOG 前提更新：tarfile.FilterError.tarinfo を対応へ反転
  // （対応 +1／未対応 -1。docs/audit/CONV-R9-CATALOG.md）。
  // 修正バッチ58：Python リファレンス新規29件（全て supported、実 CPython
  // 3.12.3 検証済み）を追加（総数 +29／対応 +29）。
  const merged = mergeCatalog(py, await loadAdvanced(py));
  assert.deepEqual(countByStatus(merged.reference), { total: 11170, supported: 4956, unsupported: 6014, unverified: 200 });
});

/* ---------------- 合併型 × GenericAlias／typing エイリアス ---------------- */

test('R7 union：GenericAlias との混成で UnionType が作れる', async () => {
  assert.equal((await runApp('print(list[int] | str)')).out, 'list[int] | str');
  assert.equal((await runApp('import types\nprint(isinstance(list[int] | str, types.UnionType))')).out, 'True');
  assert.equal((await runApp('print((list[int] | str).__args__[0] == list[int])')).out, 'True');
  assert.equal((await runApp('import typing\nprint(typing.Optional[list[int]] == (list[int] | None), (list[int] | None) == typing.Optional[list[int]])')).out, 'True True');
  assert.equal((await runApp("from typing import TypeVar\nT = TypeVar('T')\nprint((list[T] | int).__parameters__ == (T,))")).out, 'True');
});

test('R7 typing binop：Annotated／Union への | は typing.Union 形式を作る', async () => {
  assert.equal((await runApp('import typing\nprint(typing.Annotated[int, 5] | str)')).out, 'typing.Union[typing.Annotated[int, 5], str]');
  assert.equal((await runApp('import typing\nprint((typing.Union[int, str] | bytes) == typing.Union[int, str, bytes])')).out, 'True');
});

/* ---------------- peek の全経路（Fix C） ---------------- */

test('R7 peek：属性アクセスの全経路が実物どおり AttributeError／不在', async () => {
  assert.equal((await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=10)\nprint(hasattr(f, 'peek'))")).out, 'False');
  assert.equal((await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=10)\nf.write(b'0123456789ABCDEF')\nprint(hasattr(f, 'peek'))")).out, 'False');
  assert.equal((await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=10)\nprint(getattr(f, 'peek', 'NONE'))")).out, 'NONE');
  assert.equal((await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=10)\nf.peek()")).exc, 'AttributeError');
  assert.equal((await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=10)\ntype(f.peek)")).exc, 'AttributeError');
});

/* ---------------- 裸の typing エイリアス呼び出し（Fix D／F） ---------------- */

test('R7 typing 裸呼び出し：collections 具象5件は構築へ委譲される', async () => {
  assert.equal((await runApp('from typing import Deque\nprint(Deque())')).out, 'deque([])');
  assert.equal((await runApp('from typing import Counter\nprint(Counter())')).out, 'Counter()');
  assert.equal((await runApp('from typing import DefaultDict\nprint(DefaultDict())')).out, 'defaultdict(None, {})');
  assert.equal((await runApp('from typing import ChainMap\nprint(ChainMap())')).out, 'ChainMap({})');
  assert.equal((await runApp('from typing import OrderedDict\nprint(len(OrderedDict()))')).out, '0');
  assert.equal((await runApp('from typing import Deque\nprint(Deque[int]())')).out, 'deque([])');
});

test('R7 typing 裸呼び出し：モジュール属性経由でも委譲される（定数扱いで弾かない）', async () => {
  assert.equal((await runApp('import typing\nprint(typing.Deque())')).out, 'deque([])');
  assert.equal((await runApp('import typing\nprint(typing.ChainMap())')).out, 'ChainMap({})');
  assert.equal((await runApp("import typing\nprint(typing.Counter({'a': 1}))")).out, "Counter({'a': 1})");
});

test('R7 typing 裸呼び出し：特殊形式は実物どおり TypeError', async () => {
  for (const nm of ['Dict', 'List', 'Set', 'FrozenSet', 'Tuple', 'Type']) {
    const r = await runApp('from typing import ' + nm + '\n' + nm + '()');
    assert.equal(r.exc, 'TypeError', nm + '() は実物どおり TypeError');
  }
  assert.equal((await runApp('import typing\ntyping.List()')).exc, 'TypeError');
  // 非呼び出しのモジュール定数は従来どおり呼び出し不可
  assert.equal((await runApp('import math\nmath.pi()')).exc, 'TypeError');
});

/* ---------------- urllib 結果クラスの namedtuple 表面（Fix E） ---------------- */

test('R7 urllib：SplitResult 家族に _fields／_make／_replace がある', async () => {
  assert.equal((await runApp('import urllib.parse\nprint(urllib.parse.SplitResult._fields)')).out, "('scheme', 'netloc', 'path', 'query', 'fragment')");
  assert.equal((await runApp("import urllib.parse\nr = urllib.parse.urlsplit('http://a/b')\nprint(r._fields)")).out, "('scheme', 'netloc', 'path', 'query', 'fragment')");
  assert.equal((await runApp("import urllib.parse\nprint(urllib.parse.urlunsplit(urllib.parse.SplitResult._make(('http', 'a', '/b', '', ''))))")).out, 'http://a/b');
  assert.equal((await runApp("import urllib.parse\nr = urllib.parse.urlsplit(b'http://a/b')\nprint(type(r).__name__, r._fields[0])")).out, 'SplitResultBytes scheme');
  const bad = await runApp("import urllib.parse\nr = urllib.parse.urlsplit('http://a/b')\nr._replace(bogus=1)");
  assert.equal(bad.exc, 'ValueError');
});

/* ---------------- ast type_comment（Fix G） ---------------- */

test('R7 ast：type_comment は未設定でも None（クラス既定値）', async () => {
  assert.equal((await runApp("import ast\nprint(ast.FunctionDef(name='f', args=None, body=[], decorator_list=[]).type_comment)")).out, 'None');
  assert.equal((await runApp('import ast\nprint(ast.FunctionDef.type_comment)')).out, 'None');
  assert.equal((await runApp("import ast\nprint(ast.arg(arg='x').type_comment)")).out, 'None');
  assert.equal((await runApp("import ast\nprint(ast.Assign(targets=[], value=None, type_comment='tc').type_comment)")).out, 'tc');
  // 位置属性は従来どおり未設定で AttributeError（実物一致を維持）
  assert.equal((await runApp('import ast\nast.Constant(1).lineno')).exc, 'AttributeError');
});

/* ---------------- 変異スイープで発見した忠実度欠陥3件 ---------------- */

test('R7 center：CPython のパリティ規則（余り奇数×幅奇数で左に1つ多く）', async () => {
  assert.equal((await runApp("print('ab'.center(7, '*'))")).out, '***ab**');
  assert.equal((await runApp("print('ab'.center(8, '*'))")).out, '***ab***');
  assert.equal((await runApp("print('ab'.center(6, '*'))")).out, '**ab**');
  assert.equal((await runApp("print('abc'.center(8, '*'))")).out, '**abc***');
  assert.equal((await runApp("print('abc'.center(9, '*'))")).out, '***abc***');
  assert.equal((await runApp("print(b'ab'.center(7, b'*'))")).out, "b'***ab**'");
});

test('R7 a2b_base64：非厳密モードのパディング規則（実測の状態機械）', async () => {
  const ok = [
    ['aGVsbG8=x', "b'hello'"], ['YQ==YQ==', "b'a'"], ['====', "b''"],
    ['aG=VsbG8=', "b'hello'"], ['aGV=', "b'he'"], ['aGVs=', "b'hel'"],
    ['aGVs=bG8=', "b'hello'"], ['YQ=YQ==', "b'a\\x06\\x10'"], ['YQ===', "b'a'"],
  ];
  for (const [s, want] of ok) {
    const r = await runApp("import binascii\nprint(binascii.a2b_base64('" + s + "'))");
    assert.equal(r.exc, null, s);
    assert.equal(r.out, want, s);
  }
  for (const s of ['YQ', 'aG=V', 'aGVsbG8']) {
    const r = await runApp("import binascii\nbinascii.a2b_base64('" + s + "')");
    assert.equal(r.exc, 'Error', s + ' は Incorrect padding');
    assert.ok(r.raw.includes('Incorrect padding'), s + ': ' + r.raw);
  }
  for (const s of ['Y', 'Y===', 'Y=']) {
    const r = await runApp("import binascii\nbinascii.a2b_base64('" + s + "')");
    assert.equal(r.exc, 'Error', s + ' は Invalid base64-encoded string');
    assert.ok(r.raw.includes('Invalid base64-encoded string'), s + ': ' + r.raw);
  }
  // 厳密モードは従来どおり過剰データを拒否する
  const st = await runApp("import binascii\nbinascii.a2b_base64('aGVsbG8=x', strict_mode=True)");
  assert.equal(st.exc, 'Error');
});

test('R7 stringprep：in_table_* は不正な引数でも例外にせず False を返す', async () => {
  assert.equal((await runApp("import stringprep\nprint(stringprep.in_table_c11('ab'))")).out, 'False');
  assert.equal((await runApp("import stringprep\nprint(stringprep.in_table_c11(''))")).out, 'False');
  assert.equal((await runApp("import stringprep\nprint(stringprep.in_table_c11(65))")).out, 'False');
  assert.equal((await runApp("import stringprep\nprint(stringprep.in_table_c11(None))")).out, 'False');
  assert.equal((await runApp("import stringprep\nprint(stringprep.in_table_c11(' '))")).out, 'True');
  assert.equal((await runApp("import stringprep\nprint(stringprep.in_table_c12('a'))")).out, 'False');
});

/* ---------------- typing.Generic の裁定 ---------------- */

test('R7 Generic 裁定：項目自体と添字形は実物どおり、基底としての使用は PY-ENGINE 是正で実装済み', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const it = merged.reference.find((x) => x.name === 'typing.Generic');
  assert.ok(it);
  assert.equal(itemStatus(it), 'supported');
  const ex = await runApp(it.example);
  assert.equal(ex.exc, null, 'Generic の例題は動く');
  // 表示形はバッチ84のゲート裁定で実 CPython 3.12.3 実測（print／repr／str とも
  // 'typing.Generic[~T]'）に基づきピンを追随させた。旧ピン 'Generic[~T]' は
  // F9-TYPE-01 の随伴表面（repr の typing. 接頭辞欠落）の是正前の表示であり、
  // 弱体化ではなく実物への追随である。
  assert.equal((await runApp("from typing import Generic, TypeVar\nT = TypeVar('T')\nprint(Generic[T])")).out, 'typing.Generic[~T]');
  // class Box(Generic[T]) の基底としての使用は、本ラウンドで PY-REF から
  // PY-ENGINE へ申し送られ、PY-ENGINE 是正(b) で実装された（バッチ49統合）。
  // 本テストの旧期待（TypeError で停止）は申し送り時点の状態であり、統合後は
  // 実物どおりクラス定義が成立する（期待値の追随。弱体化ではない）。
  const base = await runApp("from typing import Generic, TypeVar\nT = TypeVar('T')\nclass Box(Generic[T]):\n    pass");
  assert.equal(base.exc, null);
});
