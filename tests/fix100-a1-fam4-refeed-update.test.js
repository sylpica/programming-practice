import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 家族4（F24-FUZZ-R1／R2）: refeed（update で
// スナップショット dict を取り込む）と変更系列で相関が落ち、片側
// 世界が具体化していた。
// - R1: e.update(d) で同一性格納された衝突エントリ（u:'b'）が
//   e.get(x) の同一性ヒット（x:'a'）を遮蔽する世界を、popDictLookup
//   の同一性ショートカットが見ていなかった → 後方 indet エントリに
//   異なる値があれば abstain。
// - R2 setu 形: 家族2 のスナップショット get ガードで是正。
// - R3（set 系列）は家族3 の是正でカバーされることをここでも確認。
// 期待値は実 CPython 3.12.3 の世界列挙。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const isUnkText = (t) => t.includes("実行時に決まる");

test("FUZZ-R1: e.update(d) 後の e.get(x) は {a, b} で未確定（'a' 単独にしない）", async () => {
  const code = PRE + "d={x: 'a', u: 'b'}\ne={5: 'q'}\ne.update(d)\nprint(e.get(x))";
  const r = await run(code);
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("FUZZ-R1: 添字引き e[x] も未確定（KeyError 捏造もしない）", async () => {
  const code = PRE + "d={x: 'a', u: 'b'}\ne={5: 'q'}\ne.update(d)\nprint(e[x])";
  const r = await run(code);
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
  assert.ok((r.paths || []).every((p) => !p.error), "error path must not be fabricated");
});

test("対照: 衝突の無い pop キー同一性ヒットは確定する", async () => {
  const r = await run(PRE + "d={x: 9}\nprint(d.get(x))");
  assert.deepEqual(texts(r), ["9"]);
});

test("FUZZ-R2: update 構築（ux 順）→ d[u]='z' → get(x) は {a, z} で未確定", async () => {
  const code = PRE + "d={}\nd.update({u: 'b'})\nd.update({x: 'a'})\nd[u]='z'\nprint(d.get(x))";
  const r = await run(code);
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("FUZZ-R2: update 構築（ux 順）の変更系列は片側世界を具体化しない", async () => {
  const base = PRE + "d={}\nd.update({u: 'b'})\nd.update({x: 'a'})\n";
  for (const tail of ["del d[u]\nprint(len(d))", "del d[u]\nprint(d.get(x))", "del d[x]\nprint(len(d))", "d.pop(x)\nprint(len(d))", "d.setdefault(x, 'w')\nprint(len(d))"]) {
    const r = await run(base + tail);
    assert.ok(texts(r).every(isUnkText), tail + " -> " + JSON.stringify(texts(r)));
  }
});

test("FUZZ-R3: set の remove 系列の所属・基数は未確定のまま", async () => {
  const r = await run(PRE + "t={x, u, 5}\nt.remove(u)\nprint(x in t)");
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
  const r2 = await run(PRE + "t={x, u, 5}\nt.add(u)\nt.remove(u)\nprint(len(t))");
  assert.ok(texts(r2).every(isUnkText), JSON.stringify(texts(r2)));
});
