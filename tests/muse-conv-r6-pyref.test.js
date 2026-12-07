/* 収束判定ラウンド第5試行 PY-REF レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）の実走を先に記録し、その実態に固定する。
 * - 合併型（X | Y）：等価が全面的に壊れていた（(int | str) == (int | str) が
 *   False、typing.Union との相互等価も False）。順序不感の集合等価に是正し、
 *   構築時の重複排除・単一要素への崩壊・None の NoneType 取り込み、
 *   isinstance(…, types.UnionType)、type(…) の __name__、__args__／
 *   __parameters__ 属性も実物に合わせた。
 * - __parameters__：types.GenericAlias／typing._GenericAlias の両方で常に
 *   空タプルのスタブだった。引数からの型変数収集（Annotated は第1引数のみ
 *   走査、Literal は全引数走査）に是正。
 * - types.GenericAlias の呼び出し：実物は元の型のコンストラクタへ委譲する
 *   （list[int]([1, 2]) == [1, 2]）が、虚偽原因の TypeError になっていた。
 * - typing.Annotated：__origin__ が Annotated 形式自体を返し、__metadata__
 *   が欠落し、呼び出しが虚偽原因の TypeError だった。第1引数への是正。
 *   なお get_origin(Annotated[…]) は実 3.12.3 では typing.Annotated を返す
 *   （__origin__ 属性とは異なる）ことを実走で確認し、その挙動を固定する。
 * - Callable[P, T]：ParamSpec を角括弧なしで渡す正規形（3.10 以降）が
 *   虚偽原因の TypeError になっていた。
 * - tempfile.SpooledTemporaryFile.peek：修正バッチ47が「ロールオーバー後は
 *   土台へ委譲」としたが、実 3.12.3 では前後とも AttributeError（土台の
 *   _BufferedRandom は peek を持つが SpooledTemporaryFile は公開しない）。
 * - unittest.TextTestResult.getDescription：バッチ47が TestResult 側から
 *   除去した際に spread 経由でこちらも消えていた（実物では TextTestResult
 *   だけが持つ）。TextTestResult 側にだけ復元。
 * - doctest.TestResults.skipped：3.13 追加の属性（gh-108794）を、モデル対象
 *   3.12.3 に実在するかのように項目（対応）と実装（repr／eq／hash に混入する
 *   幻のフィールド）が扱っていた。項目を未対応へ反転し、実装から除去。
 *   _fields は実物どおり ('failed', 'attempted') を返すよう追加。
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

/* ---------------- 合併型（X | Y） ---------------- */

test('R6 union：等価は順序不感の集合等価で typing.Union とも相互に等しい', async () => {
  assert.equal((await runApp('print((int | str) == (int | str))')).out, 'True');
  assert.equal((await runApp('print((int | str) == (str | int))')).out, 'True');
  assert.equal((await runApp('import typing\nprint((int | str) == typing.Union[int, str], typing.Union[int, str] == (int | str), typing.Union[str, int] == typing.Union[int, str])')).out, 'True True True');
  assert.equal((await runApp('import typing\nprint(typing.Optional[int] == (int | None), (int | None) == typing.Optional[int])')).out, 'True True');
  assert.equal((await runApp('print((int | str) == (int | bytes), (int | str) == int)')).out, 'False False');
});

test('R6 union：重複は取り除かれ、None は NoneType として取り込まれる', async () => {
  // PYENGINE-R14-03 是正に伴う誤ピンの訂正：実 CPython 3.12.3 では <class 'int'>
  assert.equal((await runApp('print(int | int)')).out, "<class 'int'>");
  assert.equal((await runApp('print(int | None)')).out, 'int | None');
  assert.equal((await runApp('print(int | type(None))')).out, 'int | None');
});

test('R6 union：UnionType のインスタンス判定・type 名・属性・辞書キー', async () => {
  assert.equal((await runApp('import types\nprint(isinstance(int | str, types.UnionType))')).out, 'True');
  assert.equal((await runApp('print(type(int | str).__name__)')).out, 'UnionType');
  assert.equal((await runApp('print((int | str).__parameters__)')).out, '()');
  assert.equal((await runApp("d = {int | str: 'a'}\nprint(d[str | int])")).out, 'a');
  assert.equal((await runApp('print((str | int) in {int | str})')).out, 'True');
});

/* ---------------- __parameters__ ---------------- */

test('R6 __parameters__：PEP 585 側の収集（重複排除・入れ子・同一性）', async () => {
  const pre = "from typing import TypeVar\nT = TypeVar('T')\nS = TypeVar('S')\n";
  assert.equal((await runApp(pre + 'print(list[T].__parameters__)')).out, '(~T,)');
  assert.equal((await runApp(pre + 'print(dict[T, S].__parameters__)')).out, '(~T, ~S)');
  assert.equal((await runApp(pre + 'print(dict[T, T].__parameters__)')).out, '(~T,)');
  assert.equal((await runApp(pre + 'print(list[dict[str, T]].__parameters__)')).out, '(~T,)');
  assert.equal((await runApp(pre + 'print(list[T].__parameters__[0] is T)')).out, 'True');
});

test('R6 __parameters__：typing 側の収集（Literal は全引数、Annotated は第1引数のみ）', async () => {
  const pre = "from typing import TypeVar\nT = TypeVar('T')\n";
  assert.equal((await runApp('from typing import TypeVar, Union\nT = TypeVar(\'T\')\nprint(Union[T, int].__parameters__)')).out, '(~T,)');
  assert.equal((await runApp(pre + 'from typing import Literal\nprint(Literal[T].__parameters__)')).out, '(~T,)');
  assert.equal((await runApp(pre + 'from typing import Annotated\nprint(Annotated[T, 5].__parameters__)')).out, '(~T,)');
  assert.equal((await runApp(pre + 'from typing import Annotated\nprint(Annotated[int, T].__parameters__)')).out, '()');
  assert.equal((await runApp("from typing import TypeVar, Callable, ParamSpec\nT = TypeVar('T')\nS = TypeVar('S')\nP = ParamSpec('P')\nprint(Callable[[T], S].__parameters__, Callable[P, T].__parameters__)")).out, '(~T, ~S) (~P, ~T)');
});

/* ---------------- GenericAlias の呼び出し ---------------- */

test('R6 GenericAlias call：元の型のコンストラクタへ委譲される', async () => {
  assert.equal((await runApp('print(list[int]([1, 2]))')).out, '[1, 2]');
  assert.equal((await runApp("print(dict[str, int]({'a': 1}))")).out, "{'a': 1}");
  assert.equal((await runApp('print(sorted(set[int]([1, 1, 2])))')).out, '[1, 2]');
});

/* ---------------- Annotated ---------------- */

test('R6 Annotated：__origin__ は第1引数、__metadata__ が実在し、呼び出しは委譲される', async () => {
  // 注：クラス値同士の is はエンジン全体で未確定（int is int も未確定）なため == で固定する
  assert.equal((await runApp('from typing import Annotated\nprint(Annotated[int, 5].__origin__ == int)')).out, 'True');
  assert.equal((await runApp("from typing import Annotated\nprint(Annotated[int, 5, 'x'].__metadata__)")).out, "(5, 'x')");
  assert.equal((await runApp("from typing import Annotated\nprint(Annotated[int, 5]('42'))")).out, '42');
  assert.equal((await runApp("from typing import Annotated\nprint(Annotated[list[int], 'm']([1, 2]))")).out, '[1, 2]');
  assert.equal((await runApp("from typing import List\nprint(hasattr(List[int], '__metadata__'))")).out, 'False');
});

test('R6 get_origin(Annotated[…]) は実 3.12.3 どおり typing.Annotated を返す（__origin__ 属性とは異なる）', async () => {
  const r = await runApp('from typing import Annotated, get_origin\nprint(get_origin(Annotated[int, 5]) is Annotated)');
  assert.equal(r.out, 'True');
});

/* ---------------- Callable[P, T] ---------------- */

test('R6 Callable：ParamSpec 形と Ellipsis 形が受理される', async () => {
  // 実 CPython 3.12.3 の表示も ~P（ParamSpec の repr）であることを実走で確認済み
  assert.equal((await runApp("from typing import Callable, ParamSpec\nP = ParamSpec('P')\nprint(Callable[P, int])")).out, 'typing.Callable[~P, int]');
  assert.equal((await runApp('from typing import Callable\nprint(Callable[..., int])')).out, 'typing.Callable[..., int]');
  assert.equal((await runApp('from typing import Callable\nprint(Callable[[int, str], bool])')).out, 'typing.Callable[[int, str], bool]');
});

/* ---------------- SpooledTemporaryFile.peek ---------------- */

test('R6 peek：ロールオーバー前後とも AttributeError（実 3.12.3 実走）', async () => {
  const pre = await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=100, mode='w+b')\nf.peek(1)");
  assert.equal(pre.exc, 'AttributeError');
  const post = await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=4, mode='w+b')\nf.write(b'0123456789')\nf.peek(1)");
  assert.equal(post.exc, 'AttributeError');
  assert.equal((await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=4, mode='w+b')\nf.write(b'0123456789')\nprint(hasattr(f, 'name'))")).out, 'True');
});

/* ---------------- TextTestResult.getDescription ---------------- */

test('R6 getDescription：TextTestResult だけが持つ（クラス・インスタンス両方）', async () => {
  assert.equal((await runApp("import unittest\nprint(hasattr(unittest.TextTestResult, 'getDescription'), hasattr(unittest.TestResult, 'getDescription'))")).out, 'True False');
  assert.equal((await runApp("import io, unittest\nres = unittest.TextTestResult(io.StringIO(), True, 1)\nprint(hasattr(res, 'getDescription'))")).out, 'True');
  // 注：戻り値そのものの固定は、TestCase のサブクラス化がモデルで名前つき
  // 未対応のため実ケース値を構築できず、クラス表面の復元に留める。
  // 実装は実物の「doc が無ければ str(test)」分岐（shortDescription() は
  // このモデルでは常に None）に一致させてある。
});

/* ---------------- doctest.TestResults ---------------- */

test('R6 TestResults：skipped フィールドは無く、_fields は実物どおり', async () => {
  assert.equal((await runApp('import doctest\nprint(doctest.TestResults(0, 3))')).out, 'TestResults(failed=0, attempted=3)');
  assert.equal((await runApp('import doctest\nprint(hasattr(doctest.TestResults(0, 3), \'skipped\'))')).out, 'False');
  assert.equal((await runApp('import doctest\nprint(doctest.TestResults._fields, doctest.TestResults(0, 3)._fields)')).out, "('failed', 'attempted') ('failed', 'attempted')");
  assert.equal((await runApp('import doctest\nprint(doctest.TestResults(0, 3) == doctest.TestResults(0, 3))')).out, 'True');
});

test('R6 TestResults.skipped 項目：未対応へ反転され理由が項目固有', async () => {
  const merged = mergeCatalog(py, await loadAdvanced(py));
  const it = merged.reference.find((x) => x.name === 'doctest.TestResults.skipped');
  assert.ok(it);
  assert.equal(itemStatus(it), 'unsupported');
  assert.ok((it.caution || '').includes('3.13'), 'caution に版の開示がある');
  assert.deepEqual(countByStatus(merged.reference), { total: 11170, supported: 4956, unsupported: 6014, unverified: 200 }); // 収束R7 PY-REF（R7-V）：版ゲート家族15件を未対応へ反転（対応 -15／未対応 +15。実 3.12.3 に不在を実測）。収束R9 CATALOG：tarfile.FilterError.tarinfo を対応へ反転（対応 +1／未対応 -1）// 修正バッチ58：Python リファレンス新規29件（全て supported、実 CPython 3.12.3 検証済み）を追加（総数 +29／対応 +29）。本テストの skipped 反転の検証自体は不変// 修正バッチ60：第16試行 CATALOG 裁定により inspect 3型14件（ClosureVars／Attribute／Arguments、全て supported、実 CPython 3.12.3 検証済み）を追加（総数 +14／対応 +14）// 修正バッチ61：inspect 関数2件（classify_class_attrs／getargs、いずれも unsupported）を追加（総数 +2／未対応 +2）
});

/* ---------------- pstats.SortKey（定数スイープで発見） ---------------- */

test('R6 SortKey：StrEnum 意味論（str は値、文字列と等しく、辞書キーが互換）', async () => {
  assert.equal((await runApp('import pstats\nprint(str(pstats.SortKey.CALLS))')).out, 'calls');
  assert.equal((await runApp('import pstats\nprint(repr(pstats.SortKey.CALLS))')).out, "<SortKey.CALLS: 'calls'>");
  assert.equal((await runApp("import pstats\nprint(pstats.SortKey.CALLS == 'calls')")).out, 'True');
  assert.equal((await runApp("import pstats\nd = {pstats.SortKey.CALLS: 1}\nprint(d['calls'])")).out, '1');
  assert.equal((await runApp("import pstats\nprint(pstats.SortKey('calls') == pstats.SortKey.CALLS)")).out, 'True');
  const bad = await runApp("import pstats\npstats.SortKey('bogus')");
  assert.equal(bad.exc, 'ValueError');
});

/* ---------------- optparse.Option の定数（定数スイープで発見） ---------------- */

test('R6 optparse.Option：ACTIONS 等は実物どおりタプル（順序も実物どおり）', async () => {
  assert.equal((await runApp('import optparse\nprint(optparse.Option.ACTIONS)')).out, "('store', 'store_const', 'store_true', 'store_false', 'append', 'append_const', 'count', 'callback', 'help', 'version')");
  assert.equal((await runApp('import optparse\nprint(optparse.Option.TYPES, optparse.Option.STORE_ACTIONS)')).out, "('string', 'int', 'long', 'float', 'complex', 'choice') ('store', 'store_const', 'store_true', 'store_false', 'append', 'append_const', 'count')");
});

/* ---------------- typing コレクションエイリアスの呼び出し（ゼロ引数探査で発見） ---------------- */

test('R6 typing エイリアス：添字形の呼び出しは元のクラスへ委譲、List は実物どおり TypeError', async () => {
  assert.equal((await runApp('import typing\nprint(typing.Deque[int]())')).out, 'deque([])');
  assert.equal((await runApp('import typing\nprint(typing.DefaultDict[str, int]())')).out, 'defaultdict(None, {})');
  const bad = await runApp('import typing\ntyping.List[int]()');
  assert.equal(bad.exc, 'TypeError');
});
