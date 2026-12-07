import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ74「fix74-pyhash」の回帰テスト
// （PYENGINE-HASH-R31-01〜05、G05-R31-01／02、G04-R31-02、
// UC-PYENGINE-HASH-R31-02 の再実測裁定分）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走（値／例外型／
// __hash__ 回数／__eq__ 回数を分けて測定）で裏付けた。計数フィクスチャは
// 構築後にカウンタをリセットし、キーは変数経由または事前構築した
// オペランドで渡して測る（式内リテラル構築の挿入分を数えないため）。
// 例外は try/except で型名を印字して突合する。
// set.pop() の選択は UC-PYENGINE-R23-01 の保持により未知モデルのまま
// なので、pop 残余のケースでは「全分岐で確定する事実」（KeyError の有無、
// 未確定表示）だけを固定し、分岐で変わる具体値（sorted／len）は固定しない。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
// H：相異なるハッシュ（100+v）、__hash__ と __eq__ の両方を数える
const H = "class H:\n    n = 0\n    e = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        H.n = H.n + 1\n        return 100 + self.v\n    def __eq__(self, o):\n        H.e = H.e + 1\n        return isinstance(o, H) and self.v == o.v\n    def __repr__(self): return 'H' + str(self.v)\n";
// C：全キーが衝突するハッシュ（42）、__hash__ と __eq__ の両方を数える
const C = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n";
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\n";
const PH = H + IMP;
const PC = C + IMP;

test("R31-01: list／tuple の count／index／remove が要素の __eq__ で照合する", async () => {
  // dict 要素（等値ディスパッチ未接続で従来は無言の 0／虚偽 ValueError）
  assert.equal(await out1(PH + "lst = [{H(1): 5}, {H(1): 5}]\nH.n = 0\nH.e = 0\nprint(lst.count({H(1): 5}), H.n, H.e)\nprint(lst.index({H(1): 5}))"), "2 1 2\n0");
  assert.equal(await out1(PH + "tp = ({H(1): 5}, {H(1): 5})\nprint(tp.count({H(1): 5}))\nprint(tp.index({H(1): 5}))"), "2\n0");
  // カスタム __eq__ 要素そのもの
  assert.equal(await out1(PH + "lst = [H(1), H(2), H(1)]\nk = H(1)\nH.n = 0\nprint(lst.count(k), H.n)\nprint([H(1), H(2)].index(H(2)))\nprint((H(1), H(2), H(1)).count(H(1)))\ntry:\n    print((H(1), H(2)).index(H(2)))\nexcept ValueError:\n    print('ValueError')\nprint([H(1)].count(H(9)))\ntry:\n    [H(1)].index(H(9))\n    print('noerr')\nexcept ValueError:\n    print('ValueError')"), "2 0\n1\n2\n1\n0\nValueError");
  // ChainMap 要素とマッピングモデル要素（MAP_EQ 経由の等値）
  assert.equal(await out1(PH + "lst = [ChainMap({H(1): 5}), ChainMap({H(1): 5})]\narg = ChainMap({H(1): 5})\nH.n = 0\nprint(lst.count(arg), H.n)"), "2 8");
  assert.equal(await out1(PH + "class SD(dict):\n    pass\nd = {H(1): 5}\nmodels = [SD({H(1): 5}), Counter({H(1): 5}), OrderedDict({H(1): 5}), UserDict({H(1): 5}), defaultdict(int, {H(1): 5}), MappingProxyType({H(1): 5})]\nfor m in models:\n    print([m, m].count(d))\n    print([m].index(d))"), "2\n0\n2\n0\n2\n0\n2\n0\n2\n0\n2\n0");
  // list.remove も同じ等値ディスパッチ（監査は count／index のみ名指し
  // だったが、同根の欠陥としてあわせて是正した）
  assert.equal(await out1(PH + "lst = [H(1), H(2)]\nlst.remove(H(2))\nprint(lst)\ntry:\n    lst.remove(H(9))\n    print('noerr')\nexcept ValueError:\n    print('ValueError')"), "[H1]\nValueError");
});

test("R31-02: 異なる NaN オブジェクトは同一キーとして扱わない（同一性のみ一致）", async () => {
  assert.equal(await out1("n = float('nan')\nd = {n: 5}\nm = float('nan')\nprint(m in d, d.get(m))\na = float('nan')\nb = float('nan')\nprint(len({a: 1, b: 2}))\nprint(n in d, d[n])\nprint(float('nan') == float('nan'))\nd[m] = 7\nprint(len(d))\nprint(d[m])"), "False None\n2\nTrue 5\nFalse\n2\n7");
  assert.equal(await out1("n = float('nan')\nm = float('nan')\nprint(len({n, m}))\nprint(m in {n})\nprint(n in {n})\ns = {n}\ns.add(m)\nprint(len(s))\ns.discard(m)\nprint(len(s))\ntry:\n    s.remove(m)\n    print('removed')\nexcept KeyError:\n    print('KeyError')"), "2\nFalse\nTrue\n2\n1\nKeyError");
  // タプルキーの要素としての NaN も同一性で切り分ける
  assert.equal(await out1("n = float('nan')\nm = float('nan')\nd = {(n, 1): 5}\nprint((m, 1) in d)\nprint((n, 1) in d)\nprint(len({(n, 1): 5, (m, 1): 6}))"), "False\nTrue\n2");
});

test("R31-03: mappingproxy が dict サブクラスの __missing__ を委譲する", async () => {
  assert.equal(await out1("from types import MappingProxyType\nclass MD(dict):\n    def __missing__(self, k):\n        return 99\nsrc = MappingProxyType(MD({'a': 1}))\ntry:\n    print(src['zz'])\nexcept KeyError:\n    print('KeyError')\nprint(src['a'])\nprint(src.get('zz'))\nprint('zz' in src)"), "99\n1\nNone\nFalse");
});

test("R31-03 補足: dict サブクラスの __missing__ 直接形は名指しの正直な停止のまま（UC-PYENGINE-HASH-R31-01 保持）", async () => {
  const r = await run("class MD(dict):\n    def __missing__(self, k):\n        return 99\ntry:\n    print(MD({'a': 1})['zz'])\nexcept KeyError:\n    print('KeyError')");
  const errs = errors(r).map((e) => (e && e.message) || String(e)).join(" ");
  assert.ok(errs.includes("__missing__"), errs);
  assert.ok(errs.includes("未対応"), errs);
});

test("R31-04: proxy 経由ビューの集合演算はラップ元ビューと同じ計数になる（keys -）", async () => {
  assert.equal(await out1(PH + "class SD(dict):\n    pass\nsrc = MappingProxyType(Counter({H(1): 5, H(9): 7}))\nH.n = 0\nr = src.keys() - {H(1)}\nprint('Counter', len(r), H.n)\nsrc = MappingProxyType(defaultdict(int, {H(1): 5, H(9): 7}))\nH.n = 0\nr = src.keys() - {H(1)}\nprint('dd', len(r), H.n)\nsrc = MappingProxyType(SD({H(1): 5, H(9): 7}))\nH.n = 0\nr = src.keys() - {H(1)}\nprint('SD', len(r), H.n)\nsrc = MappingProxyType(UserDict({H(1): 5, H(9): 7}))\nH.n = 0\nr = src.keys() - {H(1)}\nprint('UD', len(r), H.n)\nsrc = MappingProxyType(OrderedDict({H(1): 5, H(9): 7}))\nH.n = 0\nr = src.keys() - {H(1)}\nprint('OD', len(r), H.n)\nsrc = MappingProxyType(ChainMap({H(1): 5}, {H(9): 7}))\nH.n = 0\nr = src.keys() - {H(1)}\nprint('CM', len(r), H.n)"), "Counter 1 3\ndd 1 3\nSD 1 3\nUD 1 4\nOD 1 5\nCM 1 4");
});

test("R31-04: proxy 経由ビュー（items -／keys &／keys <=・==／keys >=）の計数", async () => {
  assert.equal(await out1(PH + "od = OrderedDict([(H(1), 5), (H(2), 6)])\nud = UserDict({H(1): 5, H(2): 6})\ncm = ChainMap({H(1): 5}, {H(2): 6})\nprobe = {(H(1), 5)}\nH.n = 0\nH.e = 0\nr1 = list(MappingProxyType(od).items() - probe)\nprint('OD', len(r1), H.n)\nH.n = 0\nH.e = 0\nr2 = list(MappingProxyType(cm).items() - probe)\nprint('CM', len(r2), H.n)\nH.n = 0\nH.e = 0\nr3 = list(MappingProxyType(ud).items() - probe)\nprint('UD', len(r3), H.n)"), "OD 1 6\nCM 1 6\nUD 1 7");
  assert.equal(await out1(PH + "src = MappingProxyType(OrderedDict([(H(1), 5), (H(2), 6)]))\nH.n = 0\nr = src.keys() & {H(1), H(3)}\nprint('OD', len(r), H.n)\nsrc = MappingProxyType(UserDict({H(1): 5, H(2): 6}))\nH.n = 0\nr = src.keys() & {H(1), H(3)}\nprint('UD', len(r), H.n)"), "OD 1 6\nUD 1 5");
  assert.equal(await out1(PH + "src = MappingProxyType(OrderedDict([(H(1), 5), (H(2), 6)]))\nH.n = 0\nprint(src.keys() <= {H(1), H(9), H(3)}, H.n)\nH.n = 0\nprint(src.keys() == {H(1), H(2)}, H.n)"), "False 7\nTrue 6");
  assert.equal(await out1(PH + "src = MappingProxyType(ChainMap({H(1): 5}, {H(9): 7}))\nH.n = 0\nprint(src.keys() >= {H(1)}, H.n)"), "True 2");
});

test("R31-04: proxy(ChainMap) の消費と proxy(OrderedDict) の反復の計数", async () => {
  assert.equal(await out1(PH + "src = MappingProxyType(ChainMap({H(1): 5}, {H(9): 7}))\nt = {}\nH.n = 0\nt.update(src)\nprint(len(t), H.n)\nH.n = 0\nd2 = dict(src)\nprint(len(d2), H.n)\nH.n = 0\nd3 = {**src}\nprint(len(d3), H.n)"), "2 5\n2 5\n2 5");
  assert.equal(await out1(PH + "src = MappingProxyType(OrderedDict([(H(1), 5), (H(9), 7)]))\nH.n = 0\nprint(sorted([x.v for x in src]), H.n)"), "[1, 9] 2");
});

test("R31-05: UserDict == dict の変換 __eq__ 探査（両方向）", async () => {
  assert.equal(await out1(PC + "u = UserDict({C(1): 5, C(2): 6})\nd = {C(1): 5, C(2): 6}\nC.n = 0\nC.e = 0\nprint(u == d, C.n, C.e)\nC.n = 0\nC.e = 0\nprint(d == u, C.n, C.e)"), "True 8 7\nTrue 8 7");
});

test("R31-05: update／dict() の供給源消費探査（OD／UD／proxy(OD)）", async () => {
  assert.equal(await out1(PC + "src = OrderedDict([(C(1), 5), (C(2), 6)])\nt = {}\nC.n = 0\nC.e = 0\nt.update(src)\nprint('OD', len(t), C.n, C.e)\nC.n = 0\nC.e = 0\nd2 = dict(src)\nprint('OD-dict', len(d2), C.n, C.e)\nsrc = UserDict({C(1): 5, C(2): 6})\nt = {}\nC.n = 0\nC.e = 0\nt.update(src)\nprint('UD', len(t), C.n, C.e)\nC.n = 0\nC.e = 0\nd2 = dict(src)\nprint('UD-dict', len(d2), C.n, C.e)\nsrc = MappingProxyType(OrderedDict([(C(1), 5), (C(2), 6)]))\nt = {}\nC.n = 0\nC.e = 0\nt.update(src)\nprint('proxyOD', len(t), C.n, C.e)"), "OD 2 6 3\nOD-dict 2 6 3\nUD 2 6 3\nUD-dict 2 6 3\nproxyOD 2 6 3");
});

test("R31-05: 空ターゲットへの dict 系供給源の取り込みは探査なし（Counter／dd／SD）", async () => {
  assert.equal(await out1(PC + "class SD(dict):\n    pass\nsrc = Counter({C(1): 5, C(2): 6})\nt = {}\nC.n = 0\nC.e = 0\nt.update(src)\nprint('Counter', len(t), C.n, C.e)\nsrc = defaultdict(int, {C(1): 5, C(2): 6})\nt = {}\nC.n = 0\nC.e = 0\nt.update(src)\nprint('dd', len(t), C.n, C.e)\nsrc = SD({C(1): 5, C(2): 6})\nt = {}\nC.n = 0\nC.e = 0\nt.update(src)\nprint('SD', len(t), C.n, C.e)"), "Counter 2 0 0\ndd 2 0 0\nSD 2 0 0");
  // SD 供給源の全入口（update／dict／{**}／|=）と、非空ターゲットでは
  // 探査経路が残ることもあわせて固定する
  assert.equal(await out1(PC + "class SD(dict): pass\nsd = SD({C(1): 5, C(2): 6})\nC.n = 0\nC.e = 0\nt = {}\nt.update(sd)\nprint('upd', len(t), C.n, C.e)\nC.n = 0\nC.e = 0\nd = dict(sd)\nprint('dict', len(d), C.n, C.e)\nC.n = 0\nC.e = 0\nd2 = {**sd}\nprint('star', len(d2), C.n, C.e)\nC.n = 0\nC.e = 0\nt2 = {}\nt2 |= sd\nprint('ior', len(t2), C.n, C.e)\nC.n = 0\nC.e = 0\nt3 = {C(9): 1}\nt3.update(sd)\nprint('upd-nonempty', len(t3), C.n, C.e)"), "upd 2 0 0\ndict 2 0 0\nstar 2 0 0\nior 2 0 0\nupd-nonempty 3 1 3");
});

test("R31-05: items ビュー - と keys ビュー ^ の __eq__ 探査", async () => {
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\nprobe = {(C(1), 5)}\nC.n = 0\nC.e = 0\nr = d.items() - probe\nprint(len(r), C.n, C.e)"), "1 2 1");
  assert.equal(await out1(PC + "d = {C(1): 5, C(2): 6}\ns9 = {C(2), C(9)}\nC.n = 0\nC.e = 0\nr = d.keys() ^ s9\nprint(len(r), C.n, C.e)"), "2 0 5");
});

test("R31-05: set の ^ は相手コピーへのトグル合成、^= は左へのトグル（回数が異なる）", async () => {
  assert.equal(await out1(PC + "a = {C(1), C(2), C(3)}\nb = {C(2), C(9)}\nC.n = 0\nC.e = 0\nr = a ^ b\nprint('bin', len(r), C.n, C.e)\na2 = {C(1), C(2), C(3)}\nC.n = 0\nC.e = 0\na2 ^= b\nprint('inplace', len(a2), C.n, C.e)"), "bin 3 0 9\ninplace 3 0 8");
});

test("G05-R31-01: UserDict.pop の __eq__ 回数（ヒット／既定値つきミス／KeyError）", async () => {
  assert.equal(await out1(PH + "ud = UserDict({H(1): 5, H(9): 7})\nH.n = 0\nH.e = 0\nprint(ud.pop(H(1)), H.n, H.e)\nud2 = UserDict({H(1): 5, H(9): 7})\nH.n = 0\nH.e = 0\nprint(ud2.pop(H(3), -1), H.n, H.e)\nud3 = UserDict({H(1): 5, H(9): 7})\nH.n = 0\nH.e = 0\ntry:\n    ud3.pop(H(3))\n    print('noerr')\nexcept KeyError:\n    print('KeyError', H.n, H.e)"), "5 3 3\n-1 1 0\nKeyError 1 0");
});

test("G05-R31-02: ChainMap.pop は実物では起きない __eq__ を呼ばない", async () => {
  assert.equal(await out1(PH + "cm = ChainMap({H(1): 5}, {H(2): 6})\nH.n = 0\nH.e = 0\nprint(cm.pop(H(2), -1), H.n, H.e)\ncm2 = ChainMap({H(1): 5}, {H(2): 6})\nH.n = 0\nH.e = 0\nprint(cm2.pop(H(1)), H.n, H.e)\ncm3 = ChainMap({H(1): 5}, {H(2): 6})\nH.n = 0\nH.e = 0\ntry:\n    cm3.pop(H(2))\n    print('noerr')\nexcept KeyError:\n    print('KeyError', H.n, H.e)"), "-1 1 0\n5 1 1\nKeyError 1 0");
});

test("G04-R31-02: pop 後に symmetric_difference_update で確定不在になった要素の remove は KeyError", async () => {
  const out = await out1("s = {1, 2, 3}\ns.pop()\ns.symmetric_difference_update([2, 9])\ntry:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')");
  assert.ok(out.includes("KeyError2"), out);
  assert.ok(!out.includes("removed2"), out);
  // 対照：discard／difference_update で確定不在になる従来形も維持する
  const out2 = await out1("s = {1, 2, 3}\ns.pop()\ns.discard(2)\ntry:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')\ns2 = {1, 2, 3}\ns2.pop()\ns2.difference_update([2])\ntry:\n    s2.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')");
  assert.equal(out2, "KeyError2\nKeyError2");
});

test("UC-PYENGINE-HASH-R31-02 再実測: pop 後の intersection_update で len の確定表示が消え、remove は KeyError", async () => {
  // 実 CPython（pop が 1 を取り出す決定的実行）では len 1 だが、pop の
  // 選択が未知のモデルでは到達可能な len は 1 と 2 の両方であり、
  // 旧実装の「len 0 の確定表示」は到達不能値の虚偽表示だった。
  // 是正後は len が未確定表示になり、2 の不在（全分岐で確定）による
  // remove の KeyError だけが確定事実として残る。
  const out = await out1("s = {1, 2, 3}\ns.pop()\ns.intersection_update([1, 3])\ntry:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')\nprint(len(s))");
  assert.ok(out.includes("KeyError2"), out);
  assert.ok(!out.includes("removed2"), out);
  assert.ok(out.includes("実行時に決まる"), out);
});
