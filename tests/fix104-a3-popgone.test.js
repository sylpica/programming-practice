import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ104 A3（M9 回帰是正）: pop(x) の削除記録（__goneKeys100）が
// 針・ヒットエントリ双方と未確定衝突する形では、x==u の世界でヒット
// エントリ自体が一緒に削除されるため、同一性ヒット画定
// （identityHitSafe104）で KeyError 世界を落としてはならない。
// 一方、記号キー反復の本体（refeed の d[k]）では反復要素は生存キー
// だけが供給されるため、画定を落とすと捏造 KeyError が再発する
// （RG1）。期待値は実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、
// u∈{1,2,3,5,9} の最大15世界）に基づく。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const UNK_MARK = "実行時に決まる：";
const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const UPD1 = SU + "d={}\nd.update({x: 'a', u: 'b', 5: 'c'})\n";
const UPDT = SU + "d={5: 'c'}\nd.update({x: 'a'})\nd.update({u: 'b'})\n";
const UPDK = SU + "d={}\nd.update({x: 'a'})\nd.update({u: 'b', 5: 'c'})\n";

const forkKeyError = async (code) => {
  const r = await run(code);
  assert.ok(errKinds(r).some((e) => e.startsWith("KeyError")), code + " -> " + JSON.stringify(errKinds(r)));
  assert.ok(outTexts(r).length > 0, code);
  assert.ok(!outTexts(r).includes("True") && !outTexts(r).includes("False"), code + " -> " + JSON.stringify(outTexts(r)));
};
const allKeyError = async (code) => {
  const r = await run(code);
  assert.ok(r.paths.length >= 1, code);
  assert.ok(r.paths.every((p) => p.error), code);
  assert.ok(errKinds(r).every((e) => e.startsWith("KeyError")), code);
};

test("fix104-a3 pop(x) 後の getitem は構築形によらず KeyError 分岐を提示する", async () => {
  await forkKeyError(UPD1 + "d.pop(x)\nprint(d[u])");
  await forkKeyError(UPDT + "d.pop(x)\nprint(d[u])");
  await forkKeyError(UPDK + "d.pop(x)\nprint(d[u])");
  await forkKeyError(SU + "d={x: 'a', u: 'b', 5: 'c'}\nd.pop(x)\nprint(d[u])");
});

test("fix104-a3 既定値つき pop(x, None) でも refeed なしでは KeyError 分岐を提示する", async () => {
  await forkKeyError(UPD1 + "d.pop(x, None)\nprint(d[u])");
});

test("fix104-a3 pop(u) 後の d[u] は全世界 KeyError", async () => {
  await allKeyError(UPD1 + "d.pop(u)\nprint(d[u])");
});

test("fix104-a3 pop(x) 後の d.get(u) は KeyError を捏造しない", async () => {
  const r = await run(UPD1 + "d.pop(x)\nprint(d.get(u))");
  assert.deepEqual(errKinds(r), [], JSON.stringify(errKinds(r)));
  assert.ok(outTexts(r).length > 0);
});

test("fix104-a3 pop(x) 後の d[5] は KeyError にならず誤値を確定しない", async () => {
  const r = await run(UPD1 + "d.pop(x)\nprint(d[5])");
  assert.deepEqual(errKinds(r), [], JSON.stringify(errKinds(r)));
  for (const t of outTexts(r)) assert.ok(t.includes(UNK_MARK) || t === "'c'", t);
});

test("fix104-a3 RG1 境界: pop(x, None)＋refeed 後の消費者は捏造 KeyError を出さない", async () => {
  const RF = "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\n";
  for (const tail of ["print(d.get(u))", "print(len(d))", "print(x in d)", "print(sorted(d.items()))"]) {
    const r = await run(UPD1 + "d.pop(x, None)\n" + RF + tail);
    assert.deepEqual(errKinds(r), [], tail + " -> " + JSON.stringify(errKinds(r)));
  }
  // refeed 後の getitem も捏造値・捏造 KeyError を出さず未確定に倒れる
  const r = await run(UPD1 + "d.pop(x, None)\n" + RF + "print(d[u])");
  assert.deepEqual(errKinds(r), [], JSON.stringify(errKinds(r)));
  assert.ok(outTexts(r).every((t) => t.includes(UNK_MARK)), JSON.stringify(outTexts(r)));
});
