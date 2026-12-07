import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 自己検査是正（家族9 の固定確認で検出した家族1／3／5 の回帰）。
// - H 系列：del 後の len が衝突世界（要素数 0）を落として 1 に誤確定していた
// - G-cm-q5-getx：ChainMap の getitem が同一性ヒットを見落として KeyError 世界を捏造していた
// - G-setitem-q3-get5：書込み曖昧記録の 'same' 判定で d[5] の確定値が落ちていた
// - N-setitem-q5-star-xin：{**d} の転写で素 UNK キーが脱落し x in e の確定 True が落ちていた

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outSet = async (code) => [...new Set((await run(code)).paths.flatMap((p) => (p.outputs || []).map((o) => o.text)))].sort();
const errSet = async (code) => [...new Set((await run(code)).paths.map((p) => p.error && String(p.error.message).split("：")[0]).filter(Boolean))].sort();
const P = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const UNK = "実行時に決まる：値";

test("fix98-a1 REG H: del 後の len は衝突世界を落とさない", async () => {
  for (const del of ["x", "u"]) {
    assert.deepEqual(await outSet(P + `d={x: 'a', u: 'b'}\ndel d[${del}]\nprint(len(d))`), [UNK]);
    assert.deepEqual(await outSet(P + `d={k: v for k, v in [(x, 'a'), (u, 'b')]}\ndel d[${del}]\nprint(len(d))`), [UNK]);
  }
  // 隣接形：衝突し得ないキーの del 後の len は確定のまま
  assert.deepEqual(await outSet(P + "d={x: 'a', 'k': 'b'}\ndel d[x]\nprint(len(d))"), ["1"]);
  // 隣接形：削除後に衝突キーを上書きした len は確定のまま（値が変われば記録は無効）
  assert.deepEqual(await outSet(P + "d={x: 'a', u: 'b'}\ndel d[x]\nd[u]='c'\nprint(len(d))"), ["1"]);
});

test("fix98-a1 REG G-cm: ChainMap の同一性キー getitem は KeyError 世界を捏造しない", async () => {
  const code = P + "from collections import ChainMap\ncm=ChainMap({x: 'a', u: 'b'})\nprint(cm[x])";
  assert.deepEqual(await outSet(code), ["実行時に決まる：辞書の値"]);
  assert.deepEqual(await errSet(code), []);
});

test("fix98-a1 REG G-setitem: 書込み順序が確定する get は確定値を返す", async () => {
  const U = "u=int(input())\n";
  assert.deepEqual(await outSet(U + "d={}\nd[u]='a'\nd[5]='b'\nprint(d[5])"), ["b"]);
  // 逆順（未確定キーの書込みが後）は未確定のまま
  assert.deepEqual(await outSet(U + "d={}\nd[5]='b'\nd[u]='a'\nprint(d[5])"), [UNK]);
  // 未確定キーの再書込みが最後なら未確定のまま
  assert.deepEqual(await outSet(U + "d={}\nd[u]='a'\nd[5]='b'\nd[u]='c'\nprint(d[5])"), [UNK]);
});

test("fix98-a1 REG star: {**d} の refeed で同一性キーの所属が落ちない", async () => {
  const B = P + "d={}\nd[x]='a'\nd[u]='b'\ne={**d}\n";
  assert.deepEqual(await outSet(B + "print(x in e)"), ["True"]);
  // 基数・引き・具体キー所属は未確定のまま（誤値化しない）
  assert.deepEqual(await outSet(B + "print(len(e))"), [UNK]);
  assert.deepEqual(await outSet(B + "print(e[x])"), [UNK]);
  assert.deepEqual(await outSet(B + "print(5 in e)"), [UNK]);
});
