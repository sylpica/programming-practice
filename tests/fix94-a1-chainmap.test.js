import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ94 クラスタA1：ChainMap 家族（F19-HC-1／HC-3／G04-01＝COEX-02／
// G04-02／COEX-03／G04-03）と setitem 格納家族（F19-2 拡大）の固定テスト。
// 期待値は実 CPython 3.12.3 の世界列挙（u は任意 int、ドメイン外の
// 具体キー 7 は衝突しないため不変、5 は衝突しうる）。
// 世界依存の表面は未確定（安全側）、世界不変の表面は正確定が正しい。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const unk = async (code) => {
  const o = await out1(code);
  assert.ok(o.includes("実行時に決まる"), code + " -> " + o);
};
const U = "u = int(input())\n";
const CM = "from collections import ChainMap\n" + U;

test("fix94-a1 HC-1 ChainMap 本体 len（素UNKキー）は要素数を落とさない", async () => {
  assert.equal(await out1(CM + "print(len(ChainMap({u: 1})))"), "1");
  assert.equal(await out1(CM + "print(len(ChainMap({}, {u: 1})))"), "1");
  assert.equal(await out1(CM + "print(len(ChainMap({u: 1}).new_child()))"), "1");
  assert.equal(await out1(CM + "print(len(ChainMap({u: 1}).copy()))"), "1");
  assert.equal(await out1(CM + "print(len(ChainMap({2: 9})))"), "1");
  await unk(CM + "print(len(ChainMap({u: 1}, {5: 2})))");
  /* 同一キーオブジェクトが両マップにある場合は要素数1が世界不変 */
  assert.equal(await out1(CM + "print(len(ChainMap({u: 1}, {u: 2})))"), "1");
  /* 相異なる素 UNK キー同士は衝突世界が残るため未確定 */
  await unk("from collections import ChainMap\nu = int(input())\nw = int(input())\nprint(len(ChainMap({u: 1}, {w: 2})))");
});

test("fix94-a1 HC-1 dict() 変換経路（ChainMap／proxy 供給源）", async () => {
  /* バッチ98 A1 期待値変更（実オラクル証拠）：単一エントリの変換は全世界で
   * len=1 が確定する（CPython 3.12.3 実測：u∈{1,2,3,5,9} で len は常に 1）。
   * 従来の未確定期待は安全側の過剰未確定であり、実値に合わせて変更する */
  assert.equal(await out1(CM + "print(len(dict(ChainMap({u: 1}))))"), "1");
  await unk(CM + "print(dict(ChainMap({u: 1})) == {5: 1})");
  assert.equal(await out1("from types import MappingProxyType\n" + U + "print(len(dict(MappingProxyType({u: 1}))))"), "1");
  assert.equal(await out1(CM + "print(len(dict(ChainMap({2: 9}))))"), "1");
});

test("fix94-a1 G04-01 ChainMap 遮蔽：先行マップの未確定キーが後段ヒットを遮蔽しうる", async () => {
  await unk(CM + "print(ChainMap({u: 1}, {5: 2}).get(5))");
  await unk(CM + "print(ChainMap({u: 1}, {5: 2})[5])");
  await unk(CM + "c = ChainMap({u: 1}, {5: 2})\nprint(c.get(5))");
  await unk(CM + "print(ChainMap({u: 1}, {5: 2}, {9: 3}).get(5))");
  /* 存在は世界不変（後段に具体キーがある）ため contains は True 確定 */
  assert.equal(await out1(CM + "print(5 in ChainMap({u: 1}, {5: 2}))"), "True");
  /* 逆順・具体遮蔽は正確定のまま */
  assert.equal(await out1(CM + "print(ChainMap({5: 2}, {u: 1}).get(5))"), "2");
  assert.equal(await out1(CM + "print(ChainMap({u: 1}, {5: 2}).get(u))"), "1");
  assert.equal(await out1(CM + "print(ChainMap({5: 1}, {5: 2}).get(5))"), "1");
  assert.equal(await out1(CM + "print(ChainMap({9: 1}, {5: 2}).get(5))"), "2");
});

test("fix94-a1 G04-02 ChainMap setitem（具体キー×UNKキー衝突）", async () => {
  await unk(CM + "cm = ChainMap({u: 1})\ncm[5] = 9\nprint(len(cm))");
  await unk(CM + "cm = ChainMap({u: 1})\ncm[5] = 9\nprint(cm.get(u))");
  /* 具体キーは後勝ちで世界不変に 9 */
  assert.equal(await out1(CM + "cm = ChainMap({u: 1})\ncm[5] = 9\nprint(cm.get(5))"), "9");
  assert.equal(await out1(CM + "cm = ChainMap({u: 1})\ncm[5] = 9\nprint(5 in cm)"), "True");
  await unk(CM + "cm = ChainMap({u: 1}).new_child()\ncm[5] = 9\nprint(cm.get(u))");
});

test("fix94-a1 COEX-03 ChainMap setitem 構築（未確定キー格納）", async () => {
  assert.equal(await out1(CM + "c = ChainMap({})\nc[u] = 1\nprint(len(c))"), "1");
  assert.equal(await out1(CM + "c = ChainMap({})\nc[u] = 1\nprint(c.get(u))"), "1");
  await unk(CM + "c = ChainMap({})\nc[u] = 1\nprint(5 in c)");
  await unk(CM + "c = ChainMap({})\nc[u] = 1\nprint(5 in c.keys())");
  await unk(CM + "c = ChainMap({})\nc[u] = 1\nprint(c.get(5))");
  await unk(CM + "c = ChainMap({})\nc[u] = 1\nprint(c == {5: 1})");
});

test("fix94-a1 G04-03 MappingProxyType は元 dict への代入・削除をライブに反映", async () => {
  const MP = "from types import MappingProxyType\n" + U;
  await unk(MP + "d = {u: 1}\nmp = MappingProxyType(d)\nd[7] = 2\nprint(len(mp))");
  await unk(MP + "d = {u: 1}\nmp = MappingProxyType(d)\nd[5] = 2\nprint(len(mp))");
  assert.equal(await out1(MP + "d = {u: 1}\nmp = MappingProxyType(d)\nd[7] = 2\nprint(mp.get(7))"), "2");
  await unk(MP + "d = {u: 1, 3: 4}\nmp = MappingProxyType(d)\ndel d[3]\nprint(len(mp))");
  assert.equal(await out1(MP + "d = {2: 1}\nmp = MappingProxyType(d)\nd[7] = 2\nprint(len(mp))"), "2");
});

test("fix94-a1 HC-3 写像ビュー items & の三値引き（ChainMap／UserDict、キー側・値側）", async () => {
  await unk(CM + "print(len(ChainMap({u: 1}).items() & {(5, 1)}))");
  await unk(CM + "print(len({(5, 1)} & ChainMap({u: 1}).items()))");
  await unk(CM + "print(ChainMap({u: 1}).items() & {(5, 1)} == {(5, 1)})");
  await unk(CM + "print((5, 1) in (ChainMap({u: 1}).items() & {(5, 1)}))");
  await unk(CM + "print(len(ChainMap({1: u}).items() & {(1, 5)}))");
  await unk("from collections import UserDict\n" + U + "print(len(UserDict({1: u}).items() & {(1, 5)}))");
  /* 非発火対照：素 dict の値側・UserDict のキー側は従来どおり未確定、
   * ChainMap items の | と keys の & も未確定のまま */
  await unk(U + "print(len({1: u}.items() & {(1, 5)}))");
  await unk("from collections import UserDict\n" + U + "print(len(UserDict({u: 1}).items() & {(5, 1)}))");
  await unk(CM + "print(len(ChainMap({u: 1}).items() | {(5, 1)}))");
  await unk(CM + "print(len(ChainMap({u: 1}).keys() & {5}))");
  /* 具体形は正確定のまま */
  assert.equal(await out1("from collections import ChainMap\nprint(len(ChainMap({2: 1}).items() & {(5, 1)}))"), "0");
  assert.equal(await out1("from collections import ChainMap\nprint(len(ChainMap({5: 1}).items() & {(5, 1)}))"), "1");
});

test("fix94-a1 F19-2拡大 setitem 格納（格納経路×所有者種：素UNKキー）", async () => {
  const pre = {
    OrderedDict: "from collections import OrderedDict\nd = OrderedDict()\n",
    defaultdict: "from collections import defaultdict\nd = defaultdict(int)\n",
    Counter: "from collections import Counter\nd = Counter()\n",
    UserDict: "from collections import UserDict\nd = UserDict()\n",
  };
  for (const [name, p] of Object.entries(pre)) {
    assert.equal(await out1(U + p + "d[u] = 1\nprint(len(d))"), "1", name + " len");
    await unk(U + p + "d[u] = 1\nprint(d.get(5, 'z'))");
    await unk(U + p + "d[u] = 1\nprint(5 in d)");
    assert.equal(await out1(U + p + "d[u] = 1\nprint(d.get(u))"), "1", name + " get(u)");
  }
  /* 深部タプルキー（F19-2 本体）も格納され、具体針は未確定 */
  assert.equal(await out1(U + "from collections import OrderedDict\nd = OrderedDict()\nd[(u, 1)] = 'a'\nprint(len(d))"), "1");
  await unk(U + "from collections import OrderedDict\nd = OrderedDict()\nd[(u, 1)] = 'a'\nprint(d.get((5, 1), 'z'))");
  /* バッチ98 A1 期待値変更（実オラクル証拠）：素 dict でも単一エントリの
   * len は全世界で 1（CPython 3.12.3 実測）。スナップショットの三値基数
   * （dictLen94）が届くようになり実値どおり確定する */
  assert.equal(await out1(U + "d = {}\nd[u] = 1\nprint(len(d))"), "1");
});
