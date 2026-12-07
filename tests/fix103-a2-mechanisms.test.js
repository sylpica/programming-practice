import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ103 クラスタA2（M3 refeed×削除記録／M5 setdefault 構築担体／
// M6 所有者担体／M7 中継集合の関係消費者／M9 pop(x)×dict 直接所属）。
// 期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の pop 戻り値で
// {1,2,3}、u は int(input()) で {1,2,3,5,9} の最大 15 世界）に基づく。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const UNK_MARK = "実行時に決まる：";
const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const UPD1 = SU + "d={}\nd.update({x: 'a', u: 'b', 5: 'c'})\n";
const SETDEFB = SU + "d={}\nd.setdefault(x, 'a')\nd.setdefault(u, 'b')\nd.setdefault(5, 'c')\n";

const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code + " paths=" + r.paths.length);
  assert.equal(outTexts(r).join("\n"), expect, code);
};
const undet = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.ok(outTexts(r).length > 0 && outTexts(r).every((t) => t.includes(UNK_MARK)), code + " -> " + JSON.stringify(outTexts(r)));
};
const allKeyError = async (code) => {
  const r = await run(code);
  assert.ok(r.paths.length >= 1, code);
  assert.ok(r.paths.every((p) => p.error), code + " paths=" + JSON.stringify(r.paths.map((p) => p.outputs)));
  assert.ok(errKinds(r).every((e) => e.startsWith("KeyError")), code);
};

/* ---- M9: pop(x)（デフォルトなし）× dict 直接所属（RET-E1） ---- */
test("fix103-a2 M9 pop(x) 後の u in d は未確定（True 捏造の是正）", async () => {
  await undet(UPD1 + "d.pop(x)\nprint(u in d)");
  await undet(SU + "d={}\nd.update({x: 'a'})\nd.update({u: 'b', 5: 'c'})\nd.pop(x)\nprint(u in d)");
  // 隣接形: pop(u) 後の u in d は確定 False のまま（未確定→誤値チェック）。
  // pop(x) 後の x in d は土台（バッチ102）でも未確定であり、その境界を保つ
  await definite(UPD1 + "d.pop(u)\nprint(u in d)", "False");
  await undet(UPD1 + "d.pop(x)\nprint(x in d)");
});
test("fix103-a2 M9 pop(x) 後の getitem は del と同型に振る舞う", async () => {
  await allKeyError(UPD1 + "d.pop(x)\nprint(d[x])");
  // d[u] は {値, KeyError} の分岐提示（del d[x] 形と同一の提示）
  const r = await run(UPD1 + "d.pop(x)\nprint(d[u])");
  assert.ok(errKinds(r).some((e) => e.startsWith("KeyError")), JSON.stringify(errKinds(r)));
  assert.ok(!outTexts(r).includes("True") && !outTexts(r).includes("False"), JSON.stringify(outTexts(r)));
});

/* ---- M5: setdefault 構築担体（世界別適用は吸収不要な形に限る） ---- */
test("fix103-a2 M5 setdefault 構築（吸収不要形）後の del 後の getitem は全世界 KeyError", async () => {
  // キーが割当て軸で解決でき衝突吸収が不要な構築は世界別に適用される
  await allKeyError(SU + "d={}\nd.setdefault(x, 'a')\nd.setdefault(5, 'c')\ndel d[x]\nprint(d[x])");
});
test("fix103-a2 M5 setdefB 構築は安全側（未確定）に倒れ確定誤値を出さない", async () => {
  // setdefB（x／u／5 の setdefault 構築）は衝突吸収（条件付きエントリ化）
  // が必要な形であり、条件付きエントリを通常エントリとして扱う後段
  // 消費者（refeed／setdefu／del 鎖）で捏造遷移が多発した実測から、
  // 世界別適用は吸収不要な形に限定した。土台と同じく未確定へ倒れる
  // ことが安全側の境界（報告書 M5 の自己是正記録参照）
  await undet(SETDEFB + "del d[x]\nprint(d[x])");
});

/* ---- M7: 中継集合の関係消費者＋discard/remove 後の全世界不在 ---- */
test("fix103-a2 M7 discard(u) 後の remove(u) は全世界 KeyError", async () => {
  await allKeyError(SU + "t={x, u, 9}\nt.discard(u)\nt.remove(u)\nprint(9 in t)");
  await allKeyError(SU + "t={x, u, 9}\nt.discard(u)\nt.remove(u)\nprint(t == set())");
});
test("fix103-a2 M7 add 構築＋discard(9) 後の t <= {9} は真空 True を出さない", async () => {
  // オラクルは全世界 False。確定 False でなくとも True 捏造は禁止
  const r = await run(SU + "t=set()\nt.add(x)\nt.add(u)\nt.add(9)\nt.discard(9)\nprint(t <= {9})");
  assert.ok(!outTexts(r).includes("True"), JSON.stringify(outTexts(r)));
  assert.deepEqual(errKinds(r), [], JSON.stringify(errKinds(r)));
});
test("fix103-a2 M7 remove(x) 後の部分集合は未確定（隣接未確定形の保持）", async () => {
  await undet(SU + "t={x, u, 9}\nt.remove(x)\nprint(t <= {9})");
});

/* ---- M6: 所有者担体（OrderedDict／defaultdict／ChainMap） ---- */
test("fix103-a2 M6 OrderedDict の del＋clear 後の getitem は KeyError 側へ倒れる", async () => {
  const OD = SU + "from collections import OrderedDict\nd=OrderedDict()\nd.update({x: 'a', u: 'b', 5: 'c'})\n";
  await allKeyError(OD + "d.clear()\nprint(d[x])");
  const r = await run(OD + "del d[x]\nd.clear()\nprint(d[u])");
  assert.ok(!outTexts(r).includes("'b'"), JSON.stringify(outTexts(r)));
});
test("fix103-a2 M6 defaultdict の del 後の本人 getitem は確定誤値を出さない", async () => {
  // 実 CPython では自動挿入で 0 になるが、土台（バッチ102）では未確定。
  // del→pop の2段形で自動挿入値を確定させると pop 自体の KeyError が
  // 落ちたまま値が確定し FAB 化する実測があったため、確定は返さず
  // 未確定の境界を保持する（報告書 M6 の撤回記録参照）
  await undet(SU + "from collections import defaultdict\nd=defaultdict(int)\nd.update({x: 'a', u: 'b', 5: 'c'})\ndel d[x]\nprint(d[x])");
});
test("fix103-a2 M6 ChainMap の del→set 後の本人 getitem は再格納値", async () => {
  const code = SU + "from collections import ChainMap\nc=ChainMap({x: 'a', u: 'b'}, {5: 'q'})\ndel c[x]\nc[x]='z'\nprint(c[x])";
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.ok(outTexts(r).length > 0 && outTexts(r).every((t) => t === "z"), code + " -> " + JSON.stringify(outTexts(r)));
});

/* ---- M3: refeed 交差（世代規則） ---- */
test("fix103-a2 M3 削除なし refeed は誤差なく未確定へ倒れる", async () => {
  await undet(UPD1 + "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\nprint(len(d))");
});
test("fix103-a2 M3 refeed 後の len は未確定の境界を保つ（隣接未確定形）", async () => {
  // 削除なし refeed の len は土台でも未確定。その境界が誤値化しないこと
  await undet(UPD1 + "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\nprint(len(d))");
});
