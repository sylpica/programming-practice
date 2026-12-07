// 収束判定ラウンド第6試行（CONV-R7）PY-ENGINE レーンの回帰テスト。
// 対象：
//   P1 前任の部分作業（CONV-R7-PYENGINE 是正）の採用分
//      - コンテナ要素表示でも __repr__／__str__ 上書きと例外インスタンスの
//        確定 repr が効く（第5試行 D4 の兄弟表面）
//      - BaseException.args の getset 意味論（タプル化・TypeError）
//      - モジュール属性の上書き／削除が呼び出し側でも尊重される
//   F1 weakref.ref／proxy の構築時 TypeError（引き継ぎ裁定 (a)）
//   F2 例外値（__exc）への属性代入・削除（組み込み例外の捕捉値を含む）
//   F3 typing.Generic の基底利用と GenericAlias（引き継ぎ裁定 (b)）
//   F4 global 宣言のスコープ全体への効力（引き継ぎ裁定 (c)＝XPARSE O-3）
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

/* ============ P1：コンテナ表示の hook（D4 兄弟表面） ============ */

test('リスト内のインスタンスも __repr__ 上書きで表示される', async () => {
  const code = `class P:\n    def __repr__(self):\n        return 'PR'\n    def __str__(self):\n        return 'PS'\np = P()\nprint([p])\nprint(str([p]))\nprint({'k': p})`;
  assert.deepEqual(await outs(code), ['[PR]\n[PR]\n{\'k\': PR}']);
});

test('コンテナ内の例外インスタンスは確定 repr で表示される', async () => {
  const code = `class E(Exception):\n    def __init__(self, c):\n        self.code = c\ne = E(3)\nprint([e])\nprint({'err': e})`;
  assert.deepEqual(await outs(code), ['[E(3)]\n{\'err\': E(3)}']);
});

test('format／repr／ascii と f文字列の変換が __format__ 系を通る', async () => {
  const code = `class E(Exception):\n    def __format__(self, spec):\n        return 'FMT'\ne = E(1)\nprint(f'{e}')\nprint(format(e))`;
  assert.deepEqual(await outs(code), ['FMT\nFMT']);
});

/* ============ P1：args の getset 意味論（__instance 経路） ============ */

test('args へのリスト代入はタプル化され str／repr に反映される', async () => {
  const code = `class E(Exception):\n    def __init__(self, c):\n        self.code = c\ne = E(1)\ne.args = [7, 'x']\nprint(e.args)\nprint(str(e))\nprint(repr(e))`;
  assert.deepEqual(await outs(code), ["(7, 'x')\n(7, 'x')\nE(7, 'x')"]);
});

test('args への文字列代入は文字のタプルになる', async () => {
  const code = `class E(Exception):\n    def __init__(self, c):\n        self.code = c\ne = E(1)\ne.args = 'xy'\nprint(e.args)`;
  assert.deepEqual(await outs(code), ["('x', 'y')"]);
});

test('args への非イテラブル代入と del args は TypeError', async () => {
  const code1 = `class E(Exception):\n    def __init__(self, c):\n        self.code = c\ne = E(1)\ne.args = 42`;
  assert.match((await errs(code1))[0] || '', /TypeError/);
  const code2 = `class E(Exception):\n    def __init__(self, c):\n        self.code = c\ne = E(1)\ndel e.args`;
  assert.match((await errs(code2))[0] || '', /TypeError/);
});

/* ============ P1：モジュール属性の上書き／削除と呼び出し ============ */

test('モジュール属性を def で上書きすると呼び出しも上書き側になる', async () => {
  const code = `import math\ndef fake(x):\n    return 99\nmath.sqrt = fake\nprint(math.sqrt(16))`;
  assert.deepEqual(await outs(code), ['99']);
});

test('モジュール属性を del すると呼び出しも AttributeError になる', async () => {
  const code = `import math\ndel math.sqrt\ntry:\n    math.sqrt(16)\n    print('no-error')\nexcept AttributeError:\n    print('attr-error')`;
  assert.deepEqual(await outs(code), ['attr-error']);
});

test('上書き前に取り出したメソッド参照は上書きの影響を受けない', async () => {
  const code = `import math\ndef fake(x):\n    return 99\nf = math.sqrt\nmath.sqrt = fake\nprint(f(16))\nprint(math.sqrt(16))`;
  assert.deepEqual(await outs(code), ['4.0\n99']);
});

/* ============ F1：weakref の構築時 TypeError（裁定 (a)） ============ */

test('weakref.ref は弱参照を作れない型に TypeError を返す', async () => {
  for (const expr of ['[1, 2]', '42', "'s'", "{'a': 1}", '(1, 2)', 'None', 'True', 'range(3)', 'slice(1, 2)']) {
    const code = `import weakref\ntry:\n    weakref.ref(${expr})\n    print('constructed')\nexcept TypeError:\n    print('TypeError')`;
    assert.deepEqual(await outs(code), ['TypeError'], expr);
  }
});

test('weakref.ref は作れる型では従来どおり進む（集合・関数・ユーザー定義クラス）', async () => {
  const code1 = `import weakref\nclass U:\n    pass\nr = weakref.ref(U())\nprint('constructed')`;
  assert.deepEqual(await outs(code1), ['constructed']);
  const code2 = `import weakref\nr = weakref.ref({1, 2})\nprint('constructed')`;
  assert.deepEqual(await outs(code2), ['constructed']);
});

test('weakref.ref は __slots__ の系譜で判定する', async () => {
  const ng = `import weakref\nclass U:\n    __slots__ = ()\ntry:\n    weakref.ref(U())\n    print('constructed')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(ng), ['TypeError']);
  const ok1 = `import weakref\nclass U:\n    __slots__ = ('__weakref__',)\nr = weakref.ref(U())\nprint('constructed')`;
  assert.deepEqual(await outs(ok1), ['constructed']);
  const ok2 = `import weakref\nclass B:\n    __slots__ = ()\nclass C(B):\n    pass\nr = weakref.ref(C())\nprint('constructed')`;
  assert.deepEqual(await outs(ok2), ['constructed']);
});

test('weakref.proxy も同じ構築時 TypeError を返す', async () => {
  const code = `import weakref\ntry:\n    weakref.proxy(42)\n    print('constructed')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code), ['TypeError']);
});

/* ============ F2：例外値（__exc）への属性代入・削除 ============ */

test('__init__ を持たない例外クラスの値にも属性を代入できる', async () => {
  const code = `class E(Exception):\n    pass\ne = E(1)\ne.args = 'xy'\nprint(e.args)\ne.note = 'hello'\nprint(e.note)\ndel e.note\nprint(hasattr(e, 'note'))`;
  assert.deepEqual(await outs(code), ["('x', 'y')\nhello\nFalse"]);
});

test('捕捉した組み込み例外の args も書き換えられ str に反映される', async () => {
  const code = `try:\n    raise ValueError('orig')\nexcept ValueError as e:\n    e.args = ['new', 5]\n    print(e.args)\n    print(str(e))`;
  assert.deepEqual(await outs(code), ["('new', 5)\n('new', 5)"]);
});

test('例外値の del args は TypeError、setattr／delattr も効く', async () => {
  const code1 = `class E(Exception):\n    pass\ne = E(1)\ntry:\n    del e.args\n    print('deleted')\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code1), ['TypeError']);
  const code2 = `class E(Exception):\n    pass\ne = E(1)\nsetattr(e, 'args', [7, 8])\nprint(e.args)\nsetattr(e, 'tag', 'T')\nprint(e.tag)`;
  assert.deepEqual(await outs(code2), ['(7, 8)\nT']);
});

/* ============ F3：Generic 基底と GenericAlias（裁定 (b)） ============ */

test('Generic[T] を基底にしたクラスが定義でき生成できる', async () => {
  const code = `from typing import Generic, TypeVar\nT = TypeVar('T')\nclass Box(Generic[T]):\n    def __init__(self, v):\n        self.v = v\nb = Box(42)\nprint(b.v)`;
  assert.deepEqual(await outs(code), ['42']);
});

test('パラメータ化されていない Generic の継承は TypeError', async () => {
  const code = `from typing import Generic\nclass Bare(Generic):\n    pass`;
  assert.match((await errs(code))[0] || '', /TypeError/);
});

test('Generic のサブクラスは添字で GenericAlias を作り、呼び出しは原点へ委譲される', async () => {
  const code = `from typing import Generic, TypeVar\nT = TypeVar('T')\nclass Box(Generic[T]):\n    def __init__(self, v):\n        self.v = v\nprint(Box[int])\nb = Box[int](42)\nprint(b.v)`;
  assert.deepEqual(await outs(code), ['Box[int]\n42']);
});

test('GenericAlias を基底にした継承が成立し、ジェネリック性が伝播する', async () => {
  const code = `from typing import Generic, TypeVar\nT = TypeVar('T')\nclass Box(Generic[T]):\n    def __init__(self, v):\n        self.v = v\nclass Sub(Box[int]):\n    pass\ns = Sub(9)\nprint(s.v)\nprint(isinstance(s, Box))\nprint(Sub[str])`;
  assert.deepEqual(await outs(code), ['9\nTrue\nSub[str]']);
});

test('通常のユーザー定義クラスへの添字は TypeError のまま（R5 保持）', async () => {
  const code = `class P:\n    pass\nprint(P[int])`;
  assert.match((await errs(code))[0] || '', /TypeError/);
});

test('type() の基底に GenericAlias は使えない（実 CPython の TypeError を保持）', async () => {
  const code = `from typing import Generic, TypeVar\nT = TypeVar('T')\nDyn = type('Dyn', (Generic[T],), {})`;
  assert.match((await errs(code))[0] || '', /TypeError/);
});

/* ============ F4：global 宣言のスコープ全体への効力（裁定 (c)） ============ */

test('global 宣言より前の import もモジュール束縛になる（O-3）', async () => {
  const code = `def f():\n    import math\n    global math\n    return math.pi\nprint(f())\nprint(math.pi)`;
  assert.deepEqual(await outs(code), ['3.141592653589793\n3.141592653589793']);
});

test('global 経由の代入はモジュール側から見える', async () => {
  const code = `counter = 0\ndef inc():\n    global counter\n    counter += 1\ninc()\ninc()\nprint(counter)`;
  assert.deepEqual(await outs(code), ['2']);
});

test('入れ子関数の global は外側のローカルに影響しない', async () => {
  const code = `x = 'module'\ndef f():\n    x = 'local'\n    def g():\n        global x\n        return x\n    return (x, g())\nprint(f())`;
  assert.deepEqual(await outs(code), ["('local', 'module')"]);
});
