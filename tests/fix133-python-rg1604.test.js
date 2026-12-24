/* 修正バッチ133 RG-1604（N50D-008）回帰テスト：重複未知キー dict リテラル
 * （例：{x: 10, u: 'a', x: 'b'}）の後勝ち上書きが、代表エントリの初出位置で
 * 判定されていたため、未知キー同士が衝突する世界で統合値が初出順に逆転し、
 * オラクル外の値 'a' の捏造提示と正当な世界 'D' の喪失が起きていた。
 * 期待値はすべて実 CPython 3.12.3 の世界列挙（x∈{1,2,3}×u∈{1,2,3,5,9}）で取得。
 * 対象 HEAD f38880b4 の修正前列挙：捏造27件／喪失（確定）95件／喪失（部分）64件。
 * 修正後：捏造0件。exact 群はアプリ提示集合がオラクル集合と完全一致すること、
 * subset 群（C7：具体キー代入が衝突世界で勝つ形）は捏造値が出ないことを固定する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const run = async (code) => py.simulate(PRE + code, structuredClone(py.model.defaults));
const outSet = (r) => [...new Set((r.paths || []).flatMap((p) => (p.outputs || []).filter((o) => o.channel === 'print').map((o) => o.text)))].sort();

const EXACT = [
  { id: "L1-C0-O1", code: "d = {x: 10, u: 'a', x: 'b'}\nprint(d.pop(x, 'D'))", expect: ["b"] },
  { id: "L1-C0-O2", code: "d = {x: 10, u: 'a', x: 'b'}\nprint(d.pop(u, 'D'))", expect: ["a", "b"] },
  { id: "L1-C0-O7", code: "d = {x: 10, u: 'a', x: 'b'}\nprint(x in d)", expect: ["True"] },
  { id: "L1-C0-O8", code: "d = {x: 10, u: 'a', x: 'b'}\nprint(u in d)", expect: ["True"] },
  { id: "L1-C0-O9", code: "d = {x: 10, u: 'a', x: 'b'}\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a"] },
  { id: "L1-C1-O1", code: "d = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["D", "b"] },
  { id: "L1-C1-O2", code: "d = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nprint(d.pop(u, 'D'))", expect: ["D", "a", "b"] },
  { id: "L1-C1-O9", code: "d = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a"] },
  { id: "L1-C2-O1", code: "d = {x: 10, u: 'a', x: 'b'}\nd.pop(5, 'D')\nprint(d.pop(x, 'D'))", expect: ["b"] },
  { id: "L1-C2-O7", code: "d = {x: 10, u: 'a', x: 'b'}\nd.pop(5, 'D')\nprint(x in d)", expect: ["True"] },
  { id: "L1-C2-O9", code: "d = {x: 10, u: 'a', x: 'b'}\nd.pop(5, 'D')\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a"] },
  { id: "L1-C4-O1", code: "d = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["D", "b"] },
  { id: "L1-C4-O2", code: "d = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(d.pop(u, 'D'))", expect: ["D", "a", "b"] },
  { id: "L1-C5-O1", code: "d = {x: 10, u: 'a', x: 'b'}\nd[x] = 'z'\nprint(d.pop(x, 'D'))", expect: ["z"] },
  { id: "L1-C5-O2", code: "d = {x: 10, u: 'a', x: 'b'}\nd[x] = 'z'\nprint(d.pop(u, 'D'))", expect: ["a", "z"] },
  { id: "L1-C7-O9", code: "d = {x: 10, u: 'a', x: 'b'}\nd[2] = 'z'\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a", "z"] },
  { id: "L10-C0-O9", code: "d = {x: 10, u: 'a', 2: 'c', x: 'b'}\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a", "c"] },
  { id: "L10-C1-O1", code: "d = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["D", "b"] },
  { id: "L10-C2-O9", code: "d = {x: 10, u: 'a', 2: 'c', x: 'b'}\nd.pop(5, 'D')\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a", "c"] },
  { id: "L10-C4-O1", code: "d = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["D", "b"] },
  { id: "L10-C5-O9", code: "d = {x: 10, u: 'a', 2: 'c', x: 'b'}\nd[x] = 'z'\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a", "c"] },
  { id: "L10-C6-O9", code: "d = {x: 10, u: 'a', 2: 'c', x: 'b'}\nd[u] = 'z'\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "z"] },
  { id: "L10-C8-O9", code: "d = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[x]\nexcept KeyError:\n    pass\nd.setdefault(x, 'z')\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a", "c"] },
  { id: "L2-C1-O1", code: "d = {x: 10, x: 'b', u: 'a'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["D", "a", "b"] },
  { id: "L2-C4-O1", code: "d = {x: 10, x: 'b', u: 'a'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["D", "a", "b"] },
  { id: "L2-C5-O1", code: "d = {x: 10, x: 'b', u: 'a'}\nd[x] = 'z'\nprint(d.pop(x, 'D'))", expect: ["z"] },
  { id: "L3-C6-O1", code: "d = {u: 'a', x: 10, x: 'b'}\nd[u] = 'z'\nprint(d.pop(x, 'D'))", expect: ["b", "z"] },
  { id: "L3-C6-O2", code: "d = {u: 'a', x: 10, x: 'b'}\nd[u] = 'z'\nprint(d.pop(u, 'D'))", expect: ["z"] },
  { id: "L4-C0-O1", code: "d = {x: 10, u: 'a', u: 'b', x: 20}\nprint(d.pop(x, 'D'))", expect: ["20"] },
  { id: "L4-C1-O1", code: "d = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["20", "D"] },
  { id: "L4-C2-O1", code: "d = {x: 10, u: 'a', u: 'b', x: 20}\nd.pop(5, 'D')\nprint(d.pop(x, 'D'))", expect: ["20"] },
  { id: "L4-C4-O1", code: "d = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["20", "D"] },
  { id: "L4-C5-O1", code: "d = {x: 10, u: 'a', u: 'b', x: 20}\nd[x] = 'z'\nprint(d.pop(x, 'D'))", expect: ["z"] },
  { id: "L5-C5-O1", code: "d = {x: 10, u: 'a', x: 'b', u: 'c'}\nd[x] = 'z'\nprint(d.pop(x, 'D'))", expect: ["z"] },
  { id: "L8-C0-O1", code: "d = {x: 10, u: 'a', x: 'b', x: 20}\nprint(d.pop(x, 'D'))", expect: ["20"] },
  { id: "L8-C1-O1", code: "d = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["20", "D"] },
  { id: "L8-C2-O1", code: "d = {x: 10, u: 'a', x: 'b', x: 20}\nd.pop(5, 'D')\nprint(d.pop(x, 'D'))", expect: ["20"] },
  { id: "L8-C4-O1", code: "d = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["20", "D"] },
  { id: "L8-C5-O1", code: "d = {x: 10, u: 'a', x: 'b', x: 20}\nd[x] = 'z'\nprint(d.pop(x, 'D'))", expect: ["z"] },
  { id: "L9-C6-O2", code: "d = {u: 'a', u: 'b', x: 10, x: 'c'}\nd[u] = 'z'\nprint(d.pop(u, 'D'))", expect: ["z"] },
];
for (const c of EXACT) {
  test('fix133 rg1604 exact: ' + c.id, async () => {
    const r = await run(c.code);
    assert.deepEqual(outSet(r), c.expect, c.id + ' ' + JSON.stringify(c.code));
  });
}

const NOFAB = [
  { id: "L1-C7-O1", code: "d = {x: 10, u: 'a', x: 'b'}\nd[2] = 'z'\nprint(d.pop(x, 'D'))", oracle: ["b", "z"] },
  { id: "L4-C7-O1", code: "d = {x: 10, u: 'a', u: 'b', x: 20}\nd[2] = 'z'\nprint(d.pop(x, 'D'))", oracle: ["20", "z"] },
  { id: "L8-C7-O1", code: "d = {x: 10, u: 'a', x: 'b', x: 20}\nd[2] = 'z'\nprint(d.pop(x, 'D'))", oracle: ["20", "z"] },
  { id: "L10-C7-O1", code: "d = {x: 10, u: 'a', 2: 'c', x: 'b'}\nd[2] = 'z'\nprint(d.pop(x, 'D'))", oracle: ["b", "z"] },
];
for (const c of NOFAB) {
  test('fix133 rg1604 nofab: ' + c.id, async () => {
    const r = await run(c.code);
    const got = outSet(r);
    for (const g of got) assert.ok(g.includes('実行時に決まる') || c.oracle.includes(g), c.id + ' fabricated: ' + g);
  });
}

test('fix133 rg1604: N50D-008 original case', async () => {
  const r = await run("d = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))");
  assert.deepEqual(outSet(r), ['D', 'b']);
});
