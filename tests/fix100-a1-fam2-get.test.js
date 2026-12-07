import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 家族2（F24-KEY-R1 get 分）: update 構築後に
// 素 UNK キーで上書きした dict の .get が、衝突世界（u == x で値が
// 'z' になる世界）を落として 'a' に誤確定していた。スナップショット
// get の確定パス／派生フォークは軸を持たない素 UNK エントリを表現
// できないため、ヒット値と異なる値の同エントリがある場合は未確定
// へ倒す（plainIndet100 ガード）。
// 期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の pop 戻り値、
// u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const isUnkText = (t) => t.includes("実行時に決まる");

test("KEY-R1 get: d[u]='z' 後の get(x) は {a, z} で未確定（'a' 単独にしない）", async () => {
  const code = PRE + "d={}\nd.update({u: 'b'})\nd.update({x: 'a'})\nd[u]='z'\nprint(d.get(x))";
  const r = await run(code);
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("対照: 上書きが無ければ get(x) は 'a' で確定する（オラクル一致）", async () => {
  const code = PRE + "d={}\nd.update({u: 'b'})\nd.update({x: 'a'})\nprint(d.get(x))";
  const r = await run(code);
  assert.deepEqual(texts(r), ["a"]);
});

test("対照: 具体キー get は従来どおり確定する", async () => {
  const r = await run("d={5: 'q', 7: 'w'}\nprint(d.get(5))");
  assert.deepEqual(texts(r), ["q"]);
});

test("対照: 素 UNK キーを含むスナップショットの具体針 get は COEX-01 契約どおり未確定（土台と同一）", async () => {
  const code = PRE + "d={}\nd.update({u: 'b'})\nd.update({5: 'q'})\nprint(d.get(5))";
  const r = await run(code);
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});
