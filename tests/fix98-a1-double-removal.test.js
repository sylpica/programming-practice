import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族8: 系列長3の同一キー二重除去（F22-MUT-1）。
// 期待値は実 CPython 3.12.3 の全世界列挙: リテラル構築 dict への
// 2回目の pop(x)／del d[x] は全世界 KeyError（x のエントリは
// 1回目で全世界とも除去済み。u==x 世界では構築時に統合されている）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));

const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nd = {x: 'a', u: 'b', 5: 'c'}\n";
const allKeyError = async (code) => {
  const r = await run(code);
  assert.ok(r.paths.length >= 1, code);
  assert.ok(r.paths.every((p) => p.error && String(p.error.message).startsWith("KeyError")), code + " -> " + JSON.stringify(r.paths.map((p) => [p.outputs, p.error && p.error.message])));
};

test("fix98-a1 MUT-1 二重除去は全世界 KeyError（第3手で具体化しない）", async () => {
  await allKeyError(PRE + "d.pop(x)\nd.pop(x)\nd.clear()\nprint(9 in d)");
  await allKeyError(PRE + "d.pop(x)\nd.pop(x)\nprint(9 in d)");
  await allKeyError(PRE + "d.pop(x)\nd.pop(x)\nprint(d.get(x))");
  await allKeyError(PRE + "d.pop(x)\nd[9] = 'z'\nd.pop(x)\nprint(9 in d)");
  await allKeyError(PRE + "d.pop(x)\ndel d[x]\nprint(9 in d)");
  await allKeyError(PRE + "del d[x]\nd.pop(x)\nd.clear()\nprint(9 in d)");
  await allKeyError(PRE + "d[9] = 'z'\nd.pop(x)\nd.pop(x)\nprint(9 in d)");
  await allKeyError(PRE + "del d[x]\ndel d[x]\nprint(len(d))");
});

test("fix98-a1 MUT-1 clear 後の再書込みを挟む pop(x) も確定 KeyError", async () => {
  await allKeyError(PRE + "d.clear()\nd[9] = 'z'\nd.pop(x)\nprint(9 in d)");
  // clear 直後の pop は従来どおり KeyError（バッチ97 MUT-1 是正の保持）
  const r = await run(PRE + "d.clear()\ntry:\n d.pop(x)\n print('ok')\nexcept KeyError:\n print('KE')");
  assert.deepEqual(outTexts(r), ["KE"]);
});

test("fix98-a1 MUT-1 隣接形: 1回目の除去と再格納後の除去は壊さない", async () => {
  // 1回目の pop(x) は成功し、後続の観測は未確定のまま
  const r = await run(PRE + "d.pop(x)\nprint(d.get(x))");
  assert.deepEqual(errKinds(r), []);
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")));
  // 除去後に同じキーを再格納すれば再び引ける
  const r2 = await run(PRE + "d.pop(x)\nd[x] = 'z'\nprint(d.get(x))");
  assert.deepEqual(errKinds(r2), []);
  assert.deepEqual(outTexts(r2), ["z"]);
  // 具体キーの二重 pop は従来どおり2回目が KeyError
  const r3 = await run("d = {5: 'c'}\nd.pop(5)\nd.pop(5)");
  assert.ok(errKinds(r3).includes("KeyError"));
});
