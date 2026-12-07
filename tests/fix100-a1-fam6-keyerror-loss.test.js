import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 家族6（F24-KEY-R3／FUZZ-R6）: 平 dict の update
// 末尾（および具体キー setitem のサイトS）が __atomAmb の毒化で全エントリを
// 失い、後段 getitem の KeyError 世界（全世界・部分世界とも）が無音化して
// いた。是正は毒化の代わりにスナップショット表現へ変換して保持すること。
// 期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の pop 戻り値、
// u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const allErrs = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map(String);

test("F24-KEY-R3 G-update-q3-get7: update×2 後の不在キーは成功世界と KeyError 世界を列挙する", async () => {
  const r = await run(PRE + "d={}\nd.update({u: 'a'})\nd.update({5: 'b'})\nprint(d[7])");
  assert.ok(texts(r).includes("a"), JSON.stringify(texts(r)));
  assert.ok(allErrs(r).some((e) => e && e.includes("KeyError")), JSON.stringify(allErrs(r)));
});

test("部分エラー世界: update×2 後の pop キー引きも KeyError 世界を提示する", async () => {
  const r = await run(PRE + "d={}\nd.update({u: 'a'})\nd.update({5: 'b'})\nprint(d[x])");
  assert.ok(texts(r).includes("a"), JSON.stringify(texts(r)));
  assert.ok(allErrs(r).some((e) => e && e.includes("KeyError")), JSON.stringify(allErrs(r)));
});

test("具体キーの確定値は保持される（d[5] は全世界で b）", async () => {
  const r = await run(PRE + "d={}\nd.update({u: 'a'})\nd.update({5: 'b'})\nprint(d[5])");
  assert.deepEqual(texts(r), ["b"]);
});

test("update→setitem 系列でも KeyError 世界が落ちない", async () => {
  const r = await run(PRE + "d={}\nd.update({u: 'a'})\nd[5]='b'\nprint(d[7])");
  assert.ok(texts(r).includes("a"), JSON.stringify(texts(r)));
  assert.ok(allErrs(r).some((e) => e && e.includes("KeyError")), JSON.stringify(allErrs(r)));
});

test("update→setitem 後の具体キー引きは上書き後の値で確定する", async () => {
  const r = await run(PRE + "d={}\nd.update({u: 'a'})\nd[5]='b'\nprint(d[5])");
  assert.deepEqual(texts(r), ["b"]);
});

test("未確定→誤値チェック: 要素数は未確定のまま（{1,2} を単一値にしない）", async () => {
  const r = await run(PRE + "d={}\nd.update({u: 'a'})\nd.update({5: 'b'})\nprint(len(d))");
  assert.ok(texts(r).every((t) => t.includes("実行時に決まる")), JSON.stringify(texts(r)));
});
