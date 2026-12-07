// 収束判定ラウンド第5試行（CONV-R6）PY-ENGINE レーンの回帰テスト。
// 対象：ユーザー定義例外クラスの意味論の同根欠陥群（第4試行 F1 の接続漏れ）
//   D1 生成時に BaseException.__new__ が保持する args が独自 __init__ で欠落
//   D2 例外クラスの super().__init__ が虚偽の AttributeError
//   D3 裸の raise がクラスを生成せず空の例外を送出
//   D4 例外値の __str__／__repr__ 上書きが黙って無視される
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

/* ============ D1：独自 __init__ でも args が保持される ============ */

test('独自 __init__（super なし）でも args は生成引数のタプル', async () => {
  const code = `class E(Exception):\n    def __init__(self, code):\n        self.code = code\ne = E(42)\nprint(e.code)\nprint(e.args)`;
  assert.deepEqual(await outs(code), ['42\n(42,)']);
});

test('独自 __init__（super なし・複数引数）の str／repr は BaseException 規則', async () => {
  const code = `class E(Exception):\n    def __init__(self, a, b):\n        self.a = a\n        self.b = b\ne = E(1, 2)\nprint(str(e))\nprint(repr(e))`;
  assert.deepEqual(await outs(code), ['(1, 2)\nE(1, 2)']);
});

test('args の再代入は str／repr に反映される', async () => {
  const code = `class E(Exception):\n    def __init__(self, code):\n        self.code = code\ne = E(1)\ne.args = (9, 'x')\nprint(str(e))\nprint(repr(e))`;
  assert.deepEqual(await outs(code), ["(9, 'x')\nE(9, 'x')"]);
});

/* ============ D2：例外クラスの super().__init__ ============ */

test('例外クラスの __init__ から super().__init__ が呼べる', async () => {
  const code = `class E(Exception):\n    def __init__(self, code):\n        super().__init__(code)\n        self.code = code\ne = E(42)\nprint(e.code, e.args, str(e))`;
  assert.deepEqual(await outs(code), ['42 (42,) 42']);
});

test('ユーザー例外の親を経由した super().__init__ も届く', async () => {
  const code = `class A(Exception):\n    def __init__(self, code):\n        super().__init__(code)\n        self.code = code\nclass B(A):\n    def __init__(self, code):\n        super().__init__(code)\nb = B(7)\nprint(b.code, b.args)`;
  assert.deepEqual(await outs(code), ['7 (7,)']);
});

test('ValueError 派生＋super().__init__（複数引数）と except での捕捉', async () => {
  const code = `class V(ValueError):\n    def __init__(self, a, b):\n        super().__init__(a, b)\ntry:\n    raise V(1, 2)\nexcept ValueError as e:\n    print('caught', str(e), e.args)`;
  assert.deepEqual(await outs(code), ['caught (1, 2) (1, 2)']);
});

test('KeyError 派生＋super().__init__ の str は repr 形', async () => {
  const code = `class K(KeyError):\n    def __init__(self, key):\n        super().__init__(key)\n        self.key = key\ntry:\n    raise K('mk')\nexcept KeyError as e:\n    print(str(e), e.args, e.key)`;
  assert.deepEqual(await outs(code), ["'mk' ('mk',) mk"]);
});

test('親クラスで定義された独自 __init__ を継承した子でも args が保持される', async () => {
  const code = `class A(Exception):\n    def __init__(self, code):\n        super().__init__(code)\n        self.code = code\nclass B(A):\n    pass\nb = B(11)\nprint(b.code, b.args, str(b))`;
  assert.deepEqual(await outs(code), ['11 (11,) 11']);
});

/* ============ D3：裸の raise は実際に生成する ============ */

test('引数必須の独自 __init__ を持つクラスの裸 raise は TypeError', async () => {
  const code = `class E(Exception):\n    def __init__(self, code):\n        self.code = code\ntry:\n    raise E\nexcept TypeError:\n    print('TypeError')`;
  assert.deepEqual(await outs(code), ['TypeError']);
});

test('既定値つき独自 __init__ の裸 raise は初期化が走る', async () => {
  const code = `class E(Exception):\n    def __init__(self, code=99):\n        self.code = code\ntry:\n    raise E\nexcept E as e:\n    print('bare with default', e.code)`;
  assert.deepEqual(await outs(code), ['bare with default 99']);
});

test('独自 __init__ のインスタンス raise は実 args を運ぶ', async () => {
  const code = `class E(Exception):\n    def __init__(self, code):\n        super().__init__(code)\n        self.code = code\ne = E(9)\ntry:\n    raise e\nexcept E as got:\n    print(got is e, got.code, got.args, str(got))`;
  assert.deepEqual(await outs(code), ['True 9 (9,) 9']);
});

/* ============ D4：__str__／__repr__ の上書き ============ */

test('例外クラスの __str__ 上書きが str／print に効く', async () => {
  const code = `class E(Exception):\n    def __str__(self):\n        return 'custom!'\nprint(str(E('x')))\nprint(E('x'))\nprint(repr(E('x')))`;
  assert.deepEqual(await outs(code), ["custom!\ncustom!\nE('x')"]);
});

test('例外クラスの __repr__ 上書きは repr にだけ効き、str は args 規則のまま', async () => {
  const code = `class E(Exception):\n    def __repr__(self):\n        return 'E<repr>'\nprint(repr(E('x')))\nprint(str(E('x')))`;
  assert.deepEqual(await outs(code), ['E<repr>\nx']);
});

test('__str__ 上書きは未捕捉時の表示にも効く', async () => {
  const code = `class E(Exception):\n    def __str__(self):\n        return 'custom!'\nraise E('x')`;
  assert.deepEqual(await errs(code), ['E：custom!']);
});

test('__str__ 上書きは self.args を参照できる', async () => {
  const code = `class E(Exception):\n    def __str__(self):\n        return 'args=' + repr(self.args)\nprint(str(E(1, 2)))`;
  assert.deepEqual(await outs(code), ['args=(1, 2)']);
});

/* ============ 保持：状態分離と上限（新規形状） ============ */

test('並行 simulate は互いに状態が漏れない', async () => {
  const [ra, rb] = await Promise.all([
    py.simulate('import math\nmath.pi = 3\nprint(math.pi)', structuredClone(py.model.defaults)),
    py.simulate('import math\nprint(math.pi)', structuredClone(py.model.defaults)),
  ]);
  const oa = (ra.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join('\n'));
  const ob = (rb.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join('\n'));
  assert.deepEqual(oa, ['3']);
  assert.deepEqual(ob, ['3.141592653589793']);
});

test('モジュール属性の上書きは分岐パスごとに分離される', async () => {
  const code = `import math\nx = input()\nif x == "a":\n    math.pi = 3\nprint(math.pi)`;
  assert.deepEqual(await outs(code), ['3', '3.141592653589793']);
});

test('パス列挙は上限以内で打ち切りを正直に知らせる', async () => {
  const code = Array.from({ length: 11 }, () => 'if input():\n    pass').join('\n');
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  assert.equal(r.truncated, true);
  assert.ok(r.paths.length <= 2000);
  assert.ok((r.reasons || []).length > 0);
});
