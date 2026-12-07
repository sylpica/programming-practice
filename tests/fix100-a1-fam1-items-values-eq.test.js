import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 家族1（F24-KEY-R1 items／values 分・FUZZ-R4・
// HASH2-1）: 衝突しうるキー対（素 UNK キー u と pop 戻り値キー x 等）を
// 持つ dict の items／values 所属と dict 等値が、衝突世界を落として
// 誤確定していた。是正は (1) compare の世界別 items 判定での後方遮蔽
// スキャン、(2) 空性ショートカットの担体プレースホルダ誤読の修正と
// dictCarrierEq100 による担体等値の三値判定、(3) ChainMap 遅延ビュー
// 実体化の空読み abstain。
// 期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の pop 戻り値、
// u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const isUnkText = (t) => t.includes("実行時に決まる");

test("KEY-R1 items: (x, 'a') in d.items() は {False, True} で未確定（u==x 世界で組が消える）", async () => {
  const r = await run(PRE + "d={x: 'a', u: 'b'}\nprint((x, 'a') in d.items())");
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("KEY-R1 items: setitem 構築でも未確定のまま", async () => {
  const r = await run(PRE + "d={}\nd[x]='a'\nd[u]='b'\nprint((x, 'a') in d.items())");
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
});

test("HASH2-1 B7 dict 等値: 同一構築の dict 同士は全世界で等しい", async () => {
  const r = await run(PRE + "d={}\nd[x]='a'\nd[u]='b'\nprint(d == {x: 'a', u: 'b'})");
  assert.deepEqual(texts(r), ["True"]);
  const r2 = await run(PRE + "d={x: 'a', u: 'b'}\nprint(d == {x: 'a', u: 'b'})");
  assert.deepEqual(texts(r2), ["True"]);
  const r3 = await run(PRE + "d={}\nd[x]='a'\nd[u]='b'\nprint(d != {x: 'a', u: 'b'})");
  assert.deepEqual(texts(r3), ["False"]);
});

test("KEY-R1 values（ChainMap）: 'b' in d.values() を虚偽 False にしない", async () => {
  const code = PRE + "from collections import ChainMap\nd=ChainMap({})\nd[x]='a'\nd[u]='b'\nprint('b' in d.values())";
  const r = await run(code);
  assert.ok(!texts(r).includes("False"), JSON.stringify(texts(r)));
});

test("対照: 具体キーだけの ChainMap values は確定する", async () => {
  const r = await run("from collections import ChainMap\nd=ChainMap({})\nd[1]='a'\nd[2]='b'\nprint('b' in d.values())");
  assert.deepEqual(texts(r), ["True"]);
});

test("対照: 空 dict との等値は従来どおり（空性ショートカットの保持）", async () => {
  const r = await run(PRE + "d={}\nd[x]='a'\nprint(d == {})");
  assert.deepEqual(texts(r), ["False"]);
  const r2 = await run("print({} == {})");
  assert.deepEqual(texts(r2), ["True"]);
});
