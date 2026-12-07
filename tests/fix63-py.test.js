import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ63 PY修正レーンの回帰テスト（PYENGINE-R20-01〜07、
// UC-R20-01 の決着、R20-01 洗い直しの同根追加）。期待値はすべて
// 実 CPython 3.12.3（/usr/bin/python3.12）の実走で裏付けた。
// UC-R20-01 は保持：エンジンの整数モデル自体が 2**61 以上の整数を
// 未確定値とする宣言済み境界であり、__hash__ の戻り値が評価時点で
// 未確定になるため、CPython の切り詰め規則を適用する対象が存在
// しない（整数モデルの境界と同根）。保持事項（UC-R17-01／UC-R16-02、
// RegexFlag 整数モデル、typing.IO 型名表示、**kw 挿入順、
// pathlib.Path kwargs 停止）には一切触れていない。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const A = "class A:\n    def __eq__(self, o): return isinstance(o, A)\n    def __hash__(self): return 7\n";

test("PYENGINE-R20-01: dict の変更側キー等価（代入の上書き・重複排除）", async () => {
  assert.equal(await out1(A + "d = {}\nd[A()] = 'x'\nd[A()] = 'y'\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = {A(): 'x', A(): 'y'}\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = dict([(A(), 'x'), (A(), 'y')])\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = {}\nd.update([(A(), 'x'), (A(), 'y')])\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = {}\nd |= {A(): 'z'}\nprint(len(d), list(d.values()))"), "1 ['z']");
  assert.equal(await out1(A + "d = {A(): 'x'} | {A(): 'y'}\nprint(len(d), list(d.values()))"), "1 ['y']");
  assert.equal(await out1(A + "d = dict.fromkeys([A(), A()], 0)\nprint(len(d))"), "1");
  // 上書きでは元のキーオブジェクトと位置が保持される（読み取り側と一致）
  assert.equal(await out1(A + "k1 = A()\nd = {k1: 'x', 'b': 1}\nd[A()] = 'y'\nprint(list(d.keys())[0] is k1, list(d.values()))"), "True ['y', 1]");
});

test("PYENGINE-R20-01: pop／setdefault／del／clear 後の再投入が等価キーで効く", async () => {
  assert.equal(await out1(A + "d = {A(): 'v'}\nprint(d.pop(A()))"), "v");
  assert.equal(await out1(A + "d = {A(): 'x'}\nprint(d.setdefault(A(), 'y'), len(d))"), "x 1");
  assert.equal(await out1(A + "d = {}\nprint(d.setdefault(A(), 'x'))\nprint(d.setdefault(A(), 'y'), len(d))"), "x\nx 1");
  assert.equal(await out1(A + "d = {A(): 'v'}\ndel d[A()]\nprint(len(d))"), "0");
  assert.equal(await out1(A + "d = {A(): 'v'}\nd.clear()\nd[A()] = 'w'\nprint(len(d), d[A()])"), "1 w");
  assert.equal(await out1(A + "import operator\nd = {}\noperator.setitem(d, A(), 'x')\noperator.setitem(d, A(), 'y')\nprint(len(d), list(d.values()))"), "1 ['y']");
  // 引けないキーへの pop は実物どおり KeyError のまま
  assert.equal(await out1(A + "d = {}\ntry:\n    d.pop(A())\nexcept KeyError:\n    print('KeyError')"), "KeyError");
});

test("PYENGINE-R20-01: set の変更経路（add／discard／remove／update）も等価で一致", async () => {
  assert.equal(await out1(A + "s = set()\ns.add(A())\ns.add(A())\nprint(len(s))\ns.discard(A())\nprint(len(s))\ns.add(A())\ns.remove(A())\nprint(len(s))\ns.update([A(), A()])\nprint(len(s))"), "1\n0\n0\n1");
});

test("PYENGINE-R20-02: itertools.islice は無限カスタムイテレータでも遅延評価", async () => {
  const inf = "import itertools\nclass A:\n    def __iter__(self): return self\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        return self.n\n";
  assert.equal(await out1(inf + "a = A()\nprint(list(itertools.islice(a, 3)), a.n)"), "[1, 2, 3] 3");
  assert.equal(await out1("import itertools\nclass A:\n    def __iter__(self): return self\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        return self.n * 3\nprint(next(itertools.islice(A(), 2, None)))"), "9");
  assert.equal(await out1("import itertools\nprint(list(itertools.islice(iter([1, 2]), 0, None)))"), "[1, 2]");
  assert.equal(await out1("import itertools\nprint(list(itertools.islice([10, 20, 30, 40], 1, 3)))"), "[20, 30]");
  // for＋break は単一パスで必要分だけ消費する
  assert.equal(await out1("class A:\n    def __iter__(self): return self\n    def __next__(self):\n        self.n = getattr(self, 'n', 0) + 1\n        return self.n\na = A()\nfor x in a:\n    print(x)\n    break\nprint(a.n)"), "1\n1");
});

test("PYENGINE-R20-03: copy は __copy__／__deepcopy__ を発火し deepcopy は深い", async () => {
  assert.equal(await out1("import copy\nclass A:\n    def __copy__(self): return 99\nprint(copy.copy(A()))"), "99");
  assert.equal(await out1("import copy\nclass A:\n    def __deepcopy__(self, memo): return [99]\nprint(copy.deepcopy(A()))"), "[99]");
  assert.equal(await out1("import copy\nclass A: pass\na = A()\na.xs = [1, 2]\nb = copy.deepcopy(a)\nb.xs.append(3)\nprint(a.xs, b.xs, a is b)"), "[1, 2] [1, 2, 3] False");
  // shallow copy は別個体で中身を共有する
  assert.equal(await out1("import copy\nclass A: pass\na = A()\na.xs = [1, 2]\nb = copy.copy(a)\nb.xs.append(3)\nprint(a.xs, a is b)"), "[1, 2, 3] False");
});

test("PYENGINE-R20-04: 明示 dunder 属性アクセスは object の意味論で返る", async () => {
  assert.equal(await out1("class A: pass\nprint(A().__eq__(A()))"), "NotImplemented");
  assert.equal(await out1("class A: pass\na = A()\nprint(a.__eq__(a), a.__ne__(a))"), "True False");
  assert.equal(await out1("class A: pass\na = A()\nprint(callable(getattr(a, '__hash__')), callable(getattr(a, '__eq__')))"), "True True");
  assert.equal(await out1("class A: pass\na = A()\nprint(a.__str__() == a.__repr__(), type(a.__eq__).__name__)"), "True method-wrapper");
  // __getattr__ が返す通常メソッドが __len__ として効く（型側が優先）
  assert.equal(await out1("class A:\n    def four(self): return 4\n    def __getattr__(self, name):\n        if name == '__len__': return self.four\n        raise AttributeError(name)\nprint(A().__len__())"), "4");
  assert.equal(await out1("class A:\n    def seven(self): return 7\n    def __getattribute__(self, name):\n        if name == '__len__': return self.seven\n        return object.__getattribute__(self, name)\nprint(A().__len__())"), "7");
});

test("PYENGINE-R20-05: __hash__ の非 int 戻り値は容器経路でも TypeError", async () => {
  const bad = "class A:\n    def __hash__(self): return 'bad'\n";
  assert.equal(await out1(bad + "try:\n    print(A() in {1})\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1(bad + "try:\n    d = {}\n    d[A()] = 1\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1("class A:\n    def __hash__(self): return 1.5\ntry:\n    print(A() in set())\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1(bad + "try:\n    print({A()})\nexcept TypeError:\n    print('TypeError')"), "TypeError");
});

test("PYENGINE-R20-06: math.trunc/floor/ceil は __trunc__ 等の戻り値をそのまま返す", async () => {
  assert.equal(await out1("import math\nclass A:\n    def __trunc__(self): return 'TRC'\n    def __floor__(self): return 'FLR'\n    def __ceil__(self): return 'CEI'\nprint(math.trunc(A()), math.floor(A()), math.ceil(A()))"), "TRC FLR CEI");
});

test("PYENGINE-R20-07: make_dataclass の bases= と order=True", async () => {
  assert.equal(await out1("from dataclasses import make_dataclass\nclass B:\n    def greet(self): return 'hi ' + str(self.x)\nU = make_dataclass('U', ['x'], bases=(B,))\nprint(U(7).greet())"), "hi 7");
  assert.equal(await out1("from dataclasses import make_dataclass\nP = make_dataclass('P', ['x'], eq=False)\np = P(1)\nprint(p == P(1), p == p, len({p, P(1)}))"), "False True 2");
  assert.equal(await out1("from dataclasses import make_dataclass\nclass Base:\n    def __eq__(self, o): return isinstance(o, Base)\n    def __hash__(self): return 42\nR = make_dataclass('R', ['x'], bases=(Base,), eq=False)\nprint(R(1) == R(99), R(1) in {R(5)})"), "True True");
  assert.equal(await out1("from dataclasses import make_dataclass\nP = make_dataclass('P', ['x'], order=True)\nprint(P(1) < P(2), P(2) <= P(2), P(3) > P(2), P(1) >= P(2))"), "True True True False");
  assert.equal(await out1("from dataclasses import make_dataclass\nM = make_dataclass('M', ['a', 'b'], order=True)\nprint(M(1, 9) < M(2, 0), M(1, 2) < M(1, 3), M(1, 2) <= M(1, 2))"), "True True True");
  assert.equal(await out1("from dataclasses import make_dataclass\nP = make_dataclass('P', ['x'], order=True)\nprint(sorted([P(3), P(1)])[0].x)"), "1");
  assert.equal(await out1("from dataclasses import make_dataclass\nclass B2:\n    def __lt__(self, o): return True\nS = make_dataclass('S', ['x'], bases=(B2,), eq=False)\nprint(S(1) < S(2))"), "True");
  assert.equal(await out1("from dataclasses import make_dataclass\ntry:\n    make_dataclass('Q', ['x'], order=True, eq=False)\nexcept ValueError:\n    print('ValueError')"), "ValueError");
});

test("PYENGINE-R20-01 洗い直し: 辞書系ネイティブ（Counter／OrderedDict／defaultdict）の等価キー", async () => {
  assert.equal(await out1(A + "from collections import Counter\nc = Counter([A(), A(), A()])\nprint(len(c), list(c.values()))"), "1 [3]");
  assert.equal(await out1(A + "from collections import OrderedDict\nod = OrderedDict()\nod[A()] = 'x'\nod[A()] = 'y'\nprint(len(od), list(od.values()), od[A()])"), "1 ['y'] y");
  assert.equal(await out1(A + "from collections import defaultdict\ndd = defaultdict(list)\ndd[A()].append(1)\ndd[A()].append(2)\nprint(len(dd), list(dd.values()), A() in dd)"), "1 [[1, 2]] True");
});

test("UC-R20-01（決着・ピン更新）: 大きな __hash__ 戻り値は CPython の縮約規則で確定する", async () => {
  // ピン更新（バッチ105 CP4 修復レーン4で宣言）：保持の根拠は「本エンジン
  // は 2**61 以上の整数そのものを未確定値とする宣言済み境界を持つため
  // 戻り値が評価時点で未確定になる」だったが、バッチ105 A2（G01-N3）が
  // 正確整数 __exact を導入して当該境界を撤廃したため、保持の前提が
  // 消滅した。実 CPython 3.12.3 の縮約規則（Py_hash_t に収まればその
  // まま、収まらなければ PyLong ハッシュ mod 2**61-1。2**70 → 512、
  // 台帳 RG-964 で裁定取得済み）を製品側へ実装し、期待値を実物値へ更新
  // する。旧挙動（生値 1180591620717411303424 を返す）は範囲外ハッシュ
  // の捏造であり、保持でも実物でもない。
  assert.equal(await out1("class A:\n    def __hash__(self): return 2**70\nprint(hash(A()))"), "512");
  assert.equal(await out1("class A:\n    def __hash__(self): return -1\nprint(hash(A()))"), "-2");
});
