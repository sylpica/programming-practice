import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 G04G05-02（既存欠陥）: 未確定キーを含む dict の
// refeed ループ（for k in d0: d[k] = d0[k]）が、到達不能値（len の
// 確定 0）・KeyError 捏造パス・出力打切りパスを提示していた。原因は
// スナップショット保持 dict の for 反復が iterable() で列挙できず、
// パス列挙（execForcedFor）の汎用未確定要素へ落ちていたこと。是正は
// 格納エントリのキーそのもの（同一性つき）を要素列として列挙する。
// 期待値は実 CPython 3.12.3（u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const allErrs = (r) => (r.paths || []).map((p) => p.error).filter(Boolean);
const isUnkText = (t) => t.includes("実行時に決まる");

test("G04-02 RF1: refeed 後の len は {1, 2} で未確定、捏造パスなし", async () => {
  const code = "u=int(input())\nd0={u: 'a', 5: 'b'}\nd={}\nfor k in d0:\n    d[k]=d0[k]\nprint(len(d))";
  const r = await run(code);
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
  assert.deepEqual(allErrs(r), []);
  assert.ok(!texts(r).some((t) => t.includes("省略")), "no truncation path");
});

test("G04-02 RF5: 単一キー refeed の len は 1 で確定する", async () => {
  const code = "u=int(input())\nd0={u: 'a'}\nd={}\nfor k in d0:\n    d[k]=d0[k]\nprint(len(d))";
  const r = await run(code);
  assert.deepEqual(texts(r), ["1"]);
  assert.deepEqual(allErrs(r), []);
});

test("G04-02 RF2: refeed 後の get(5, '-') は '-' を捏造しない", async () => {
  const code = "u=int(input())\nd0={u: 'a', 5: 'b'}\nd={}\nfor k in d0:\n    d[k]=d0[k]\nprint(d.get(5, '-'))";
  const r = await run(code);
  assert.ok(!texts(r).includes("-"), JSON.stringify(texts(r)));
  assert.deepEqual(allErrs(r), []);
});

test("対照: 具体キーの refeed は従来どおり確定する", async () => {
  const code = "d0={1: 'a', 5: 'b'}\nd={}\nfor k in d0:\n    d[k]=d0[k]\nprint(len(d))";
  const r = await run(code);
  assert.deepEqual(texts(r), ["2"]);
});
