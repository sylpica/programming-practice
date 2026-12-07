import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 家族3（F24-KEY-R1 L-set／FUZZ-R3）＋ G04G05-04:
// set の remove／discard で同一性ヒット除去した後、残余要素が除去キーと
// 衝突しうる世界（u==x 等）で残余要素も一緒に消えることが基数・所属へ
// 届かず誤確定していた。是正は中継集合では担体を落とし、実集合では
// 毒化して基数を未確定へ倒すこと。
// 期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の pop 戻り値、
// u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const isUnkText = (t) => t.includes("実行時に決まる");

test("KEY-R1 L-set-removex: {x, u} から x を除いた len は {1, 2} で未確定", async () => {
  const r = await run(PRE + "t={x, u}\nt.remove(x)\nprint(len(t))");
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("KEY-R1 L-set: remove 後の所属も未確定（x in t は {False, True}）", async () => {
  const r = await run(PRE + "t={x, u}\nt.remove(x)\nprint(x in t)");
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("KEY-R1 L-set-removeu: {x, u} から u を除いた len は {0, 1} で未確定", async () => {
  const r = await run(PRE + "t={x, u}\nt.remove(u)\nprint(len(t))");
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("G04G05-04: 実集合 {u, 9} の discard(u) 後の len は {0, 1} で未確定", async () => {
  const r = await run(PRE + "t={u, 9}\nt.discard(u)\nprint(len(t))");
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("対照: 衝突のない二重 remove の KeyError は保持される", async () => {
  const r = await run(PRE + "t={x, 9}\nt.remove(x)\nt.remove(x)\nprint(len(t))");
  assert.ok(errKinds(r).includes("KeyError"), JSON.stringify(errKinds(r)));
});

test("対照: 具体集合の remove／discard は従来どおり確定する", async () => {
  const r1 = await run("t={1, 2, 3}\nt.remove(2)\nprint(len(t))");
  assert.deepEqual(texts(r1), ["2"]);
  const r2 = await run("t={1, 2, 3}\nt.discard(2)\nprint(len(t))");
  assert.deepEqual(texts(r2), ["2"]);
});
