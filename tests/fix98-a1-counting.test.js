import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族10: 計数（F22-CNT-03／04／05 と自己検査回帰）。
// 期待値は実 CPython 3.12.3 の実測（計数クラス C: __hash__ は 42 固定で
// C.n を、__eq__ は C.e を増やす。構築後にカウンタをリセットする）。
// CNT-03: ChainMap ビュー所属は実体化歩行ではなく abc の __getitem__
// 探査（マップごとにハッシュ1回＋衝突エントリの __eq__）＋値比較1回。
// CNT-05: 格納側の素 UNK 原子キー×具体針の items 所属は世界別に提示。
// CNT-04: pop 由来キーが全候補とも既存キーへ重なる ChainMap の
// len／キー数は重複を数えない（計数そのものは残差として報告済み）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outSet = async (code) => {
  const r = await run(code);
  return [...new Set((r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text.trim())))].sort();
};

const CDEF = `class C:
    n = 0
    e = 0
    def __init__(self, v):
        self.v = v
    def __hash__(self):
        C.n += 1
        return 42
    def __eq__(self, o):
        C.e += 1
        return isinstance(o, C) and self.v == o.v
    def __repr__(self):
        return 'C' + str(self.v)
`;
const RST = "C.n = 0\nC.e = 0\n";

test("fix98-a1 CNT-03 ChainMap items/keys 所属は探査歩行の課金", async () => {
  const cm = CDEF + "from collections import ChainMap\ncm = ChainMap({C(1): 5, C(2): 6}, {C(3): 7})\n" + RST;
  assert.deepEqual(await outSet(cm + "print((C(9), 5) in cm.items(), C.n, C.e)"), ["False 2 3"]);
  assert.deepEqual(await outSet(cm + "print((C(1), 5) in cm.items(), C.n, C.e)"), ["True 1 1"]);
  assert.deepEqual(await outSet(cm + "print(C(9) in cm.keys(), C.n, C.e)"), ["False 2 3"]);
  assert.deepEqual(await outSet(cm + "print(C(3) in cm.keys(), C.n, C.e)"), ["True 2 3"]);
});

test("fix98-a1 CNT-05 原子キー×具体針の items 所属は世界別計数", async () => {
  const pre = CDEF + "from collections import ChainMap\nu = int(input())\ncm = ChainMap({u: C(5)}, {5: C(2)})\n" + RST;
  // u==5 の世界では先頭マップでキー一致・値不一致 (False)、他の世界では
  // 後方マップで一致 (True)。どちらの世界も値比較の __eq__ は1回だけ。
  assert.deepEqual(await outSet(pre + "print((5, C(2)) in cm.items(), C.n, C.e)"), ["False 0 1", "True 0 1"]);
  assert.deepEqual(await outSet(pre + "print((5, C(5)) in cm.items(), C.n, C.e)"), ["False 0 1", "True 0 1"]);
  const miss = CDEF + "from collections import ChainMap\nu = int(input())\ncm = ChainMap({u: C(5)}, {5: C(2)})\n" + RST;
  assert.deepEqual(await outSet(miss + "print((5, C(9)) in cm.items(), C.n, C.e)"), ["False 0 1"]);
});

test("fix98-a1 CNT-04 被覆される pop キーは統合キー数に数えない", async () => {
  const pre = CDEF + "from collections import ChainMap\ns = {C(1), C(2)}\nx = s.pop()\ncm = ChainMap({x: 5}, {C(1): 6, C(2): 7})\n" + RST;
  const lens = await outSet(pre + "print(len(cm))");
  assert.deepEqual(lens.map((t) => t.split(" ")[0]), ["2"]);
  const klens = await outSet(pre + "print(len(list(cm.keys())))");
  assert.deepEqual(klens.map((t) => t.split(" ")[0]), ["2"]);
  const ilens = await outSet(pre + "print(len(list(cm.items())))");
  assert.deepEqual(ilens.map((t) => t.split(" ")[0]), ["2"]);
});

test("fix98-a1 自己検査回帰 集合等値と比較の事前走査は __eq__ を課金しない", async () => {
  const pre = CDEF + "a = {C(1), C(2)}\nb = {C(1), C(2)}\n" + RST;
  assert.deepEqual(await outSet(pre + "print(a == b, C.n, C.e)"), ["True 0 3"]);
  const sub = CDEF + "a = {C(1), C(2), C(3)}\nb = {C(2)}\n" + RST;
  assert.deepEqual(await outSet(sub + "print(a == b, C.n, C.e)"), ["False 0 0"]);
});

test("fix98-a1 自己検査回帰 ChainMap ビューの再反復は余分に課金しない", async () => {
  const pre = CDEF + "from collections import ChainMap\ncm = ChainMap({C(1): 5}, {C(1): 6, C(2): 7})\nv = cm.keys()\na = list(v)\n" + RST;
  assert.deepEqual(await outSet(pre + "b = list(v)\nprint(len(b), C.n, C.e)"), ["2 0 5"]);
});
