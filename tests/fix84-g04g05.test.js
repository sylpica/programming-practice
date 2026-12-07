import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// バッチ84 G-04／G-05 Python 表面家族（F9-G04-01〜04／06／07、F9-G05-01／02、
// 統合分 G04-05＋G05-03）の固定テスト。期待値は実 CPython 3.12.3 の
// 分岐列挙で全分岐不変を確認したもの。G04-02／04 は if 文形（F9 報告自身の
// 参照標準）と条件式形の出力一致をもって固定とする。

const py = getDefinition("python");
const lp = await loadAdvanced(py); const mp = mergeCatalog(py, lp);
if (lp.engineModule?.applyAdvancedEngine) lp.engineModule.applyAdvancedEngine(py, mp);
const cfn = getDefinition("cloudformation");
const loaded = await loadAdvanced(cfn); const merged = mergeCatalog(cfn, loaded);
if (loaded.engineModule?.applyAdvancedEngine) loaded.engineModule.applyAdvancedEngine(cfn, merged);

const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const outsPy = async (code) => {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  assert.deepEqual(errors(r), [], code);
  return (r.paths || []).map((p) => p.outputs.map((o) => o.text).join("\n"));
};
const outPy = async (code) => {
  const o = await outsPy(code);
  assert.equal(o.length, 1, code);
  return o[0];
};
const outCfn = async (code) => {
  const ind = code.split("\n").map((l) => "    " + l).join("\n");
  const r = await cfn.simulate(`def handler(event, context):\n${ind}\n    return {"requestId": event["requestId"], "status": "success", "fragment": event["fragment"]}`, structuredClone(cfn.model.defaults));
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const both = async (code, expected) => {
  assert.equal(await outPy(code), expected, "PY: " + code);
  assert.equal(await outCfn(code), expected, "CFN: " + code);
};
const PRE = "s = {1, 2, 3}\nx = s.pop()\n";
const PRE2 = PRE + "d = {1, 2, 3} - {x}\n";
const UNK = "実行時に決まる：値";

test("fix84-g04g05 G04-01 相関要素つき集合リテラルの関係（系列形を含む）", async () => {
  await both(PRE + "print({x} <= {1, 2, 3})", "True");
  await both(PRE + "print({x} >= {x})", "True");
  await both(PRE + "d = {1, 2, 3} - {x}\nd.clear()\nd.add(x)\nprint(d <= {1, 2, 3})", "True");
});

test("fix84-g04g05 G04-02／04 条件式 remove が if 文形と一致する（分岐を潰さない）", async () => {
  const ternary = PRE2 + "d.remove(1) if 1 in d else None\nprint(len(d))";
  const ifform = PRE2 + "if 1 in d:\n    d.remove(1)\nprint(len(d))";
  const ot = await outsPy(ternary);
  const oi = await outsPy(ifform);
  assert.deepEqual(ot, oi, "条件式形と if 文形の経路集合が一致すること");
  // ゲート裁定（バッチ88、統合報告書88に記録）：旧ピンは「パスに未確定文字列を
  // 含むこと」を要求していたが、これは pvCons の精度向上（バッチ88 A2）により
  // 陳腐化した部分アサーションであり、製品回帰ではない。実 CPython 3.12.3 の
  // 全世界列挙では当該形（PRE2＋条件式 remove＋print(len(d))）の len は世界ごとに
  // {2,1}（x=1→2、x=2→1、x=3→1）で、アプリ現行出力はパス集合 ["1","2"] で
  // 実測と一致する。ピンは実測で正しい振る舞いに追随させる（バッチ84
  // R7-Generic の先例。製品コードは変更しない）。
  assert.deepEqual([...ot].sort(), ["1", "2"], "分岐が保持され、len のパス集合が実 CPython の全世界列挙 {1,2} と一致すること: " + JSON.stringify(ot));
  const ternary2 = PRE2 + "d.remove(1) if 1 in d else None\nprint(d <= {1, 2, 3}, d >= {1, 2}, d.isdisjoint({9}))";
  const ifform2 = PRE2 + "if 1 in d:\n    d.remove(1)\nprint(d <= {1, 2, 3}, d >= {1, 2}, d.isdisjoint({9}))";
  assert.deepEqual(await outsPy(ternary2), await outsPy(ifform2), "関係形でも条件式形と if 文形が一致すること");
});

test("fix84-g04g05 G04-03 復元後のフィルタ内包件数（add／update／|=／^= と生成器形）", async () => {
  await both(PRE2 + "d.add(x)\nprint(len([e for e in d if e == x]))", "1");
  await both(PRE2 + "d.update({x})\nprint(len([e for e in d if e == x]))", "1");
  await both(PRE2 + "d |= {x}\nprint(len([e for e in d if e == x]))", "1");
  await both(PRE2 + "d ^= {x}\nprint(len([e for e in d if e == x]))", "1");
  await both(PRE2 + "d.add(x)\nprint(sum(1 for e in d if e == x))", "1");
  await both(PRE2 + "d.add(x)\nprint(list(d).count(x))", "1");
});

test("fix84-g04g05 G04-06 二重 pop の sorted リスト等値", async () => {
  await both(PRE + "y = s.pop()\nprint(sorted([x, y]) == sorted({1, 2, 3} - s))", "True");
});

test("fix84-g04g05 G04-07 difference_update（相関相手）後の any 述語", async () => {
  await both(PRE + "d = {1, 2, 3} - {x}\nd.update({x, 9})\nd.difference_update(s)\nprint(any(e == 9 for e in d), 9 in d, len(d))", "True True 2");
});

test("fix84-g04g05 G05-01 dict.fromkeys(台帳差) の虚偽 TypeError 是正", async () => {
  await both(PRE2 + "print(len(dict.fromkeys(d)))", "2");
  await both(PRE + "print(len(dict.fromkeys(s)))", "2");
  await both(PRE2 + "print(sorted(dict.fromkeys(d).keys()) == sorted(d))", "True");
  await both(PRE2 + "print(len(dict.fromkeys(d, 0)))", "2");
});

test("fix84-g04g05 G05-02 台帳差からの単一要素抽出の出自（== x は False 方向まで）", async () => {
  await both(PRE2 + "print(next(iter(d)) == x)", "False");
  await both(PRE2 + "print(list(d)[0] == x)", "False");
  await both(PRE2 + "print(next(iter(d)) in {1, 2, 3})", "True");
  await both(PRE2 + "e = next(iter(d))\nprint(e in [1, 2, 3])", "True");
  // 具体値との等値は分岐依存＝未確定が正しい
  await both(PRE2 + "e = next(iter(d))\nprint(e == 1)", UNK);
  await both(PRE2 + "print([e == x for e in d])", "[False, False]");
});

test("fix84-g04g05 G05-02 for 文形の要素出自（内包・list 経由との併存形）", async () => {
  // 是正フィニッシャー分：for 文の反復も内包と同じ出自解決を通ること
  await both(PRE2 + "r = []\nfor e in d:\n    r.append(e in {1, 2, 3})\nprint(r)", "[True, True]");
  await both(PRE2 + "r = []\nfor e in d:\n    r.append(e == x)\nprint(r)", "[False, False]");
  await both(PRE2 + "for e in d:\n    print(e in {1, 2, 3}, e == x)", "True False\nTrue False");
  // 併存形：同一コード内で内包形・list(d) 経由形と一致すること
  await both(PRE2 + "a = [e == x for e in d]\nb = []\nfor e in list(d):\n    b.append(e == x)\nc = []\nfor e in d:\n    c.append(e == x)\nprint(a == b, b == c)", "True True");
  await both(PRE2 + "print([e in {1, 2, 3} for e in d], sum(1 for e in d))", "[True, True] 2");
  // 具体値との等値：正準順2番目の要素は全分岐で 1 でないため False、
  // 1番目は分岐依存のため未確定（境界は for 文形でも維持される）
  await both(PRE2 + "r = []\nfor e in d:\n    r.append(e == 1)\nprint(r)", "[" + UNK + ", False]");
});

test("fix84-g04g05 統合分 list()／tuple() 再構築後の sorted 等値", async () => {
  await both(PRE2 + "print(sorted(list(d)) == sorted(d))", "True");
  await both(PRE2 + "print(sorted(tuple(d)) == sorted(d))", "True");
  await both(PRE2 + "print(sorted(list(d)) == sorted(tuple(d)))", "True");
});

test("fix84-g04g05 一般形 G-1 enumerate／zip が台帳差 d を受けても相関が落ちない（IT-09 の部分接続是正）", async () => {
  await both(PRE2 + "print([(i, e in {1, 2, 3}) for i, e in enumerate(d)])", "[(0, True), (1, True)]");
  await both(PRE2 + "print([e in {1, 2, 3} for i, e in enumerate(d)])", "[True, True]");
  await both(PRE2 + "print([a == b for a, b in zip(d, d)])", "[True, True]");
  await both(PRE2 + "print([a == b for a, b in zip(d, list(d))])", "[True, True]");
  await both(PRE2 + "print(sum(1 for a, b in zip(d, d) if a == b))", "2");
  await both(PRE2 + "print(list(enumerate(d)) == [(0, list(d)[0]), (1, list(d)[1])])", "True");
  await both(PRE2 + "print([(i, e in {1, 2, 3}) for i, e in enumerate(sorted(d))])", "[(0, True), (1, True)]");
  // 併存形：pick 形は従来どおり接続すること
  await both(PRE + "print([(i, e == x) for i, e in enumerate([x])])", "[(0, True)]");
  await both(PRE + "print([a == b for a, b in zip([x], [x])])", "[True]");
});

test("fix84-g04g05 一般形 G-2 派生反復可能体経由の for でも出自解決が一貫する（IT-01 の派生）", async () => {
  await both(PRE2 + "r = []\nfor e in sorted(d):\n    r.append(e in {1, 2, 3})\nprint(r)", "[True, True]");
  await both(PRE2 + "r = []\nfor e in sorted(d):\n    r.append(e == x)\nprint(r)", "[False, False]");
  await both(PRE2 + "r = []\nfor i, e in enumerate(d):\n    r.append(e in {1, 2, 3})\nprint(r)", "[True, True]");
  await both(PRE2 + "for i, e in enumerate(d):\n    print(e in {1, 2, 3})", "True\nTrue");
  await both(PRE2 + "r = []\nfor a, b in zip(d, list(d)):\n    r.append(a == b)\nprint(r)", "[True, True]");
  await both(PRE2 + "r = []\nfor a, b in zip(d, d):\n    r.append(a == b)\nprint(r)", "[True, True]");
  // 境界：sorted 順の位置と具体値の等値は分岐依存（先頭だけ未確定、末尾は全分岐で 1 でない）
  await both(PRE2 + "r = []\nfor e in sorted(d):\n    r.append(e == 1)\nprint(r)", "[" + UNK + ", False]");
});

test("fix84-g04g05 一般形 G-5 list(d) のアンパックで抽出要素の相関が保持される（IT-11 の併存形）", async () => {
  await both(PRE2 + "a, b = list(d)\nprint(a != b)", "True");
  await both(PRE2 + "a, b = list(d)\nprint(a == b)", "False");
  await both(PRE2 + "a, b = list(d)\nprint({a, b} == d)", "True");
  await both(PRE2 + "a, b = list(d)\nprint(sorted([a, b]) == sorted(d))", "True");
  await both(PRE2 + "a, b = list(d)\nprint(a == a, b == b)", "True True");
  // 併存形：所属は従来どおり届くこと。具体値との等値は分岐依存が正しい境界
  await both(PRE2 + "a, b = list(d)\nprint(a in {1, 2, 3}, b in {1, 2, 3})", "True True");
  await both(PRE2 + "a, b = list(d)\nprint(a == 1)", UNK);
});
