// 収束判定ラウンド第4試行（CONV-R5）PY-ENGINE レーンの回帰テスト。
// 対象：(1) ChainMap ハッシュ裁定（unhashable の是正）と兄弟型への波及、
// (2) ユーザー定義例外クラス（R25-N1 の失効した前提の是正）、
// (3) math 定数のモジュール属性上書き・削除の尊重、
// (4) バッチ46 ChainMap 是正（pop／setdefault／__eq__）の保持ピン。
// 期待値はいずれも実 CPython 3.12.3 の実走で照合済み。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function pathsOf(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  return {
    result: r,
    paths: (r.paths || []).map((p) => ({
      out: (p.outputs || []).map((o) => o.text).join('\n'),
      err: p.error ? p.error.message : null,
    })),
  };
}
const outs = async (code) => (await pathsOf(code)).paths.map((p) => p.out);
const errs = async (code) => (await pathsOf(code)).paths.map((p) => p.err);

/* ============ (1) ハッシュ裁定：unhashable な組み込みクラスの是正 ============ */

test('ChainMap は hash() で TypeError（実 CPython は unhashable）', async () => {
  const code = `from collections import ChainMap\ntry:\n    hash(ChainMap({'a': 1}))\n    print('no')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code), ['TypeError']);
});

test('ChainMap は辞書キー・集合要素にできない', async () => {
  const code = `from collections import ChainMap\ncm = ChainMap({'a': 1})\ntry:\n    d = {cm: 1}\n    print('no')\nexcept TypeError:\n    print('TypeError')\ntry:\n    s = {cm}\n    print('no')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code), ['TypeError\nTypeError']);
});

test('SimpleNamespace／SectionProxy／sys.implementation／FrameSummary も unhashable', async () => {
  const code = `import types, sys\ntry:\n    hash(types.SimpleNamespace(x=1))\n    print('no')\nexcept TypeError:\n    print('TypeError')\ntry:\n    hash(sys.implementation)\n    print('no')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code), ['TypeError\nTypeError']);
  const code2 = `import configparser\nc = configparser.ConfigParser()\nc['s'] = {'k': 'v'}\ntry:\n    hash(c['s'])\n    print('no')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code2), ['TypeError']);
  // FrameSummary は直接構築した決定的な値で固定する（extract_tb の戻りは
  // トレースバックオブジェクト由来で実行時値＝未確定がアプリの模型）
  const code3 = `import traceback\nfs = traceback.FrameSummary('f.py', 3, 'main')\ntry:\n    hash(fs)\n    print('no')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code3), ['TypeError']);
});

test('兄弟面：hash 可能な型は従来どおり（GenericAlias は値でハッシュ可能）', async () => {
  // PEP 585 の添字形（list[int]）はエンジン未実装（impl-advanced-typing.js の
  // 既知の制約）ため、対応形である types.GenericAlias コンストラクタで固定する
  const code = `import types\nd = {}\nd[types.GenericAlias(list, int)] = 'x'\nprint(d[types.GenericAlias(list, int)])\nprint(len({types.GenericAlias(list, int), types.GenericAlias(list, int), types.GenericAlias(list, str)}))`;
  assert.deepEqual(await outs(code), ['x\n2']);
  const code2 = `from collections import Counter\ntry:\n    hash(Counter())\n    print('no')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code2), ['TypeError']);
});

/* ============ (2) ユーザー定義例外クラス ============ */

test('自作例外を定義して raise／except できる', async () => {
  const code = `class MyErr(Exception):\n    pass\ntry:\n    raise MyErr('m')\nexcept MyErr as e:\n    print('caught', str(e), repr(e), e.args)`;
  assert.deepEqual(await outs(code), ["caught m MyErr('m') ('m',)"]);
});

test('自作例外の継承チェーンで捕捉できる（親で子を捕捉）', async () => {
  const code = `class AppError(Exception):\n    pass\nclass NetError(AppError):\n    pass\ntry:\n    raise NetError('n')\nexcept AppError:\n    print('caught as AppError')`;
  assert.deepEqual(await outs(code), ['caught as AppError']);
});

test('組み込み例外を継承した自作例外は親の組み込み名でも捕捉できる', async () => {
  const code = `class MyVal(ValueError):\n    pass\ntry:\n    raise MyVal('v')\nexcept ValueError as e:\n    print('caught', type(e).__name__)`;
  assert.deepEqual(await outs(code), ['caught MyVal']);
});

test('負対照：関係ないハンドラでは捕捉されず、非例外クラスの raise／except は TypeError のまま', async () => {
  const code = `class MyErr(Exception):\n    pass\ntry:\n    raise MyErr('m')\nexcept ValueError:\n    print('wrong')\nexcept Exception:\n    print('right')`;
  assert.deepEqual(await outs(code), ['right']);
  const code2 = `class Plain:\n    pass\ntry:\n    raise Plain('x')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code2), ['TypeError']);
  const code3 = `class Plain:\n    pass\ntry:\n    raise ValueError('x')\nexcept Plain:\n    print('wrong')`;
  assert.match((await errs(code3))[0] || '', /TypeError/);
});

test('自作例外の裸 raise・インスタンス raise・issubclass・isinstance', async () => {
  const code = `class MyErr(Exception):\n    pass\ntry:\n    raise MyErr\nexcept MyErr:\n    print('bare ok')`;
  assert.deepEqual(await outs(code), ['bare ok']);
  const code2 = `class MyErr(Exception):\n    pass\ne = MyErr('m')\nprint(isinstance(e, MyErr), isinstance(e, Exception), issubclass(MyErr, Exception), issubclass(MyErr, ValueError))\ntry:\n    raise e\nexcept MyErr:\n    print('instance ok')`;
  assert.deepEqual(await outs(code2), ['True True True False\ninstance ok']);
});

test('独自 __init__ を持つ自作例外でも属性が保持される', async () => {
  const code = `class MyErr(Exception):\n    def __init__(self, code):\n        self.code = code\ntry:\n    raise MyErr(42)\nexcept MyErr as e:\n    print('caught', e.code)`;
  assert.deepEqual(await outs(code), ['caught 42']);
});

test('自作例外のクラス属性と KeyError 派生の str', async () => {
  const code = `class MyErr(Exception):\n    code = 7\nprint(MyErr('m').code)`;
  assert.deepEqual(await outs(code), ['7']);
  const code2 = `class MyKey(KeyError):\n    pass\ntry:\n    raise MyKey('k')\nexcept KeyError as e:\n    print(str(e))`;
  assert.deepEqual(await outs(code2), ["'k'"]);
});

/* ============ (3) math 定数の上書き・削除 ============ */

test('math.pi の上書きは読みに反映され、次の実行では元に戻る', async () => {
  assert.deepEqual(await outs('import math\nmath.pi = 3\nprint(math.pi)'), ['3']);
  assert.deepEqual(await outs('import math\nprint(math.pi)'), ['3.141592653589793']);
});

test('del math.pi の後の読みは AttributeError', async () => {
  assert.match((await errs('import math\ndel math.pi\nprint(math.pi)'))[0] || '', /AttributeError/);
});

/* ============ (4) バッチ46 ChainMap 是正の保持 ============ */

test('ChainMap.pop は maps[0] のみ・KeyError の文面は CPython どおり', async () => {
  const code = `from collections import ChainMap\ncm = ChainMap({'a': 1}, {'b': 2})\ntry:\n    cm.pop('b')\nexcept KeyError as e:\n    print(str(e))\nprint(cm.pop('a'), cm.maps)`;
  assert.deepEqual(await outs(code), ['"Key not found in the first mapping: \'b\'"\n1 [{}, {\'b\': 2}]']);
});

test('ChainMap.setdefault と __eq__ の保持（defaultdict の __missing__ 解決を含む）', async () => {
  const code = `from collections import ChainMap, defaultdict\ncm = ChainMap({}, defaultdict(int, {'x': 5}))\nprint(cm.setdefault('x'), len(cm.maps[0]))\nprint(ChainMap({'a': 1}) == {'a': 1}, ChainMap({'a': 1}) == ChainMap({'a': 2}))`;
  assert.deepEqual(await outs(code), ['5 0\nTrue False']);
});
