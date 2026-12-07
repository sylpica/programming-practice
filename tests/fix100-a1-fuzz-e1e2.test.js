import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 FUZZ-E1（部分是正）／E2（部分是正）:
// - E1: del d[u] 後の d[u] は全世界 KeyError だが無言の未確定だった。
//   担体 del の同一性削除＋削除記録（__goneKeys100）と、dictGetFork98／
//   スナップショット subGet 入口の snapKeyGone98 判定で、setitem／
//   update 構築の del-u 単独形（3形）が確定 KeyError を提示する。
//   残差（pop-u 形・二重削除形・del-x／pop-x 形の8形）は報告書に列挙。
// - E2: pop-x 後の len（2形）とタプルキー items の comp 構築形は
//   家族4／家族1 の是正で未確定化。OrderedDict 形（4形）は
//   impl-advanced-collections.js 側のため申し送り。
// 期待値は実 CPython 3.12.3 の世界列挙（レーンのオラクル準拠）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const allErrs = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean);
const isUnkText = (t) => t.includes("実行時に決まる");

test("FUZZ-E1: del d[u] 後の d[u] は確定 KeyError を提示する（setitem 構築）", async () => {
  const code = PRE + "d={}\nd[x]='a'\nd[u]='b'\ndel d[u]\nprint(d[u])";
  const r = await run(code);
  assert.ok(allErrs(r).some((e) => e.includes("KeyError")), JSON.stringify(allErrs(r)));
});

test("FUZZ-E1: del d[u] 後の d[u] は確定 KeyError を提示する（update 構築）", async () => {
  const code = PRE + "d={}\nd.update({x: 'a'})\nd.update({u: 'b'})\ndel d[u]\nprint(d[u])";
  const r = await run(code);
  assert.ok(allErrs(r).some((e) => e.includes("KeyError")), JSON.stringify(allErrs(r)));
});

test("FUZZ-E2: pop(x) 後の len は {0, 1} で未確定（setitem／update 構築）", async () => {
  const c1 = PRE + "d={}\nd[x]='a'\nd[u]='b'\nd.pop(x)\nprint(len(d))";
  const r1 = await run(c1);
  assert.ok(texts(r1).every(isUnkText), JSON.stringify(texts(r1)));
  const c2 = PRE + "d={}\nd.update({x: 'a'})\nd.update({u: 'b'})\nd.pop(x)\nprint(len(d))";
  const r2 = await run(c2);
  assert.ok(texts(r2).every(isUnkText), JSON.stringify(texts(r2)));
});

test("対照: 削除していないキーの引きは KeyError にならない", async () => {
  const code = PRE + "d={}\nd[x]='a'\nd[u]='b'\ndel d[u]\nprint(d[x])";
  const r = await run(code);
  // u == x 世界では KeyError、他では 'a'。確定エラー単独にはならない
  assert.ok(!allErrs(r).length || texts(r).length > 0, JSON.stringify({ t: texts(r), e: allErrs(r) }));
});
