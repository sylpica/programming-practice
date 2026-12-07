import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// バッチ84 PYENGINE-HASH 家族（F9-HASH-01〜07、HASH-03 には F9-CFN-09
// 統合分を含む）の固定テスト。期待値は実 CPython 3.12.3 の分岐列挙で
// 全分岐不変を確認したもの。分岐依存が正しい境界は未確定マーカーで固定する。

const py = getDefinition("python");
const lp = await loadAdvanced(py); const mp = mergeCatalog(py, lp);
if (lp.engineModule?.applyAdvancedEngine) lp.engineModule.applyAdvancedEngine(py, mp);
const cfn = getDefinition("cloudformation");
const loaded = await loadAdvanced(cfn); const merged = mergeCatalog(cfn, loaded);
if (loaded.engineModule?.applyAdvancedEngine) loaded.engineModule.applyAdvancedEngine(cfn, merged);

const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const outPy = async (code) => {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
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
const TRYVE = "try:\n    print(EXPR)\nexcept ValueError:\n    print('ValueError')";

test("fix84-pyhash HASH-01 列等値の要素相関（list／tuple／入れ子）", async () => {
  await both(PRE2 + "print([d] == [s])", "True");
  await both(PRE2 + "print((d,) == (s,))", "True");
  await both(PRE2 + "print([[d]] == [[s]])", "True");
  await both(PRE2 + "print([d] != [s])", "False");
});

test("fix84-pyhash HASH-02 copy.copy／deepcopy の台帳相関（メソッド形との対照）", async () => {
  await both("import copy\n" + PRE2 + "print(copy.copy(d) == d)", "True");
  await both("import copy\n" + PRE2 + "print(copy.deepcopy(d) == d)", "True");
  await both(PRE2 + "print(d.copy() == d)", "True");
});

test("fix84-pyhash HASH-03 2引数 min／max と恒等形（CFN-09 float 変換を含む）", async () => {
  await both(PRE + "print(min(x, 1))", "1");
  await both(PRE + "print(max(x, 3))", "3");
  await both(PRE + "print(min(x, x) == x)", "True");
  await both(PRE + "print(max(x, x) == x)", "True");
  await both(PRE + "print(float(x) == x)", "True");
  await both(PRE + "print(float(x) in (1.0, 2.0, 3.0))", "True");
});

test("fix84-pyhash HASH-04 ハッシュ同一性キー（値は未確定のまま自己等値のみ確定）", async () => {
  await both("print(hash(frozenset({1, 2})) == hash(frozenset({1, 2})))", "True");
  await both("print(hash((1, 2)) == hash((1, 2)))", "True");
  await both("print(hash(chr(97)) == hash(chr(97)))", "True");
  await both(PRE + "print(hash(x) == hash(x))", "True");
  // ハッシュ値そのものは不透明のまま（モデル一貫性）
  const hv = await outPy("print(hash(chr(97)))");
  assert.ok(hv.startsWith("実行時に決まる"), hv);
});

test("fix84-pyhash HASH-05 辞書内包のキー列接続と変更後の併存形", async () => {
  await both(PRE2 + "print({e: e * 2 for e in d}.keys() == d)", "True");
  await both(PRE2 + "print(len({e: e * 2 for e in d}))", "2");
  await both(PRE2 + "print(sorted({e: e * 2 for e in d}.keys()) == sorted(d))", "True");
  await both(PRE2 + "print({e: e * 2 for e in d} == {e: e * 2 for e in d})", "True");
  // 供給源の後変更は結果へ波及しない（スナップショット）
  await both(PRE2 + "dd = {e: e * 2 for e in d}\nd.add(9)\nprint(dd.keys() == d, len(dd))", "False 2");
  // 結果への代入は世界別に反映される
  await both(PRE2 + "dd = {e: e * 2 for e in d}\ndd[9] = 18\nprint(len(dd), sorted(dd.keys()) == sorted(d))", "3 False");
  await both(PRE2 + "dd = {e: e * 2 for e in d}\ndd[x] = 0\nprint(dd[x], len(dd))", "0 3");
});

test("fix84-pyhash HASH-06 派生値のみの集合リテラル（重複排除境界を壊さない）", async () => {
  await both(PRE + "print(len({x * 2}))", "1");
  await both(PRE + "print({x * 2} == {x * 2})", "True");
  await both(PRE + "print(len({x, x}))", "1");
  // {2} と重なる分岐でのみ縮むため len は分岐依存＝未確定が正しい
  await both(PRE + "print(len({x * 2} | {2}))", UNK);
});

test("fix84-pyhash HASH-07 index の線引き（証明可能な不在は ValueError／分岐依存は未確定）", async () => {
  await both(PRE2 + TRYVE.replace("EXPR", "list(d).index(9)"), "ValueError");
  await both(PRE + "print(list({x}).index(x))", "0");
  await both(PRE + "print(tuple({x}).index(x))", "0");
  await both(PRE + "print([x].index(x))", "0");
  // x は構成上 d に決して含まれない（相関で不在が証明できる）ため全分岐 ValueError
  await both(PRE2 + TRYVE.replace("EXPR", "list(d).index(x)"), "ValueError");
  // 1 は x=1 の分岐でのみ d から落ちるため、分岐依存＝未確定が正しい
  await both(PRE2 + "print(list(d).index(1))", UNK);
});

test("fix84-pyhash HASH-07 sorted 結果形の index 合同走査（是正フィニッシャー分）", async () => {
  // sorted() の戻り値（__cwVals 注記つき未確定リスト）も合同走査の対象
  await both(PRE2 + TRYVE.replace("EXPR", "sorted(d).index(9)"), "ValueError");
  // 針が相関値 x の形でも、不在が相関で証明できるため全分岐 ValueError
  await both(PRE2 + TRYVE.replace("EXPR", "sorted(d).index(x)"), "ValueError");
  // 変数へ束縛した形でも同じ
  await both(PRE2 + "lst = sorted(d)\n" + TRYVE.replace("EXPR", "lst.index(9)"), "ValueError");
  // 対照形：在席位置が分岐依存の構成では未確定が正しい（HASH-07 の境界）
  await both(PRE2 + "print(sorted(d).index(1))", UNK);
  await both(PRE2 + "print(sorted(d).index(2))", UNK);
});
