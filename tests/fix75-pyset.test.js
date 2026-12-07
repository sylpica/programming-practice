import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ75「fix75-pyset」の回帰テスト
// （G04-R32-01〜04、PYENGINE-HASH-R32-06／07）。
// 期待値はすべて実 CPython 3.12.3 の分岐列挙（pop が取りうる全要素に
// ついて成り立つ確定事実）で裏付けた。set.pop() の選択自体は
// UC-PYENGINE-R23-01 の保持により未知モデルのままなので、分岐で変わる
// 具体値（sorted／len の具体数）は固定せず、全分岐で確定する事実
// （KeyError の有無、確定存在、パス列挙の両分岐）だけを固定する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const REM = (n) => "try:\n    s.remove(" + n + ")\n    print('removed" + n + "')\nexcept KeyError:\n    print('KeyError" + n + "')";

test("G04-R32-01: s -= {2}（演算子形）でも確定不在台帳が効き remove は KeyError", async () => {
  // 実 CPython：pop が 2 を除去した分岐でも -= で除去した分岐でも 2 は確定不在
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns -= {2}\n" + REM(2)), "KeyError2");
  // 対照：メソッド形 difference_update も従来どおり KeyError（バッチ74の固定を維持）
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns.difference_update([2])\n" + REM(2)), "KeyError2");
});

test("G04-R32-02: s ^= {2, 9}（演算子形）でも remove(2) は KeyError、remove(9) は成功", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns ^= {2, 9}\n" + REM(2) + "\n" + REM(9)), "KeyError2\nremoved9");
});

test("G04-R32-03: s = s.symmetric_difference([2, 9])（再代入形）でも台帳が引き継がれる", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s.symmetric_difference([2, 9])\n" + REM(2) + "\n" + REM(9)), "KeyError2\nremoved9");
  // 再代入形の difference／intersection でも同じく台帳が引き継がれる
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s.difference({2})\n" + REM(2)), "KeyError2");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns = s.intersection({1, 3})\n" + REM(2)), "KeyError2");
});

test("G04-R32-04: pop 汚染後に update で追加した要素が intersection_update で除去されれば remove は KeyError", async () => {
  // 実 CPython：9 は update で確定追加された後 intersection_update で確定除去される（pop の分岐に依存しない）
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns.update([9])\ns.intersection_update([1, 3])\n" + REM(2) + "\n" + REM(9)), "KeyError2\nKeyError9");
});

test("PYENGINE-HASH-R32-06: symmetric_difference_update の混合オペランドで追加される要素の確定存在が落ちない", async () => {
  // 実 CPython（全分岐）：9 は元集合に無く symdiff で必ず追加される
  const out = await out1("s = {1, 2, 3}\ns.pop()\ns.symmetric_difference_update([2, 9])\nprint(9 in s)\n" + REM(9) + "\n" + REM(2));
  assert.equal(out, "True\nremoved9\nKeyError2");
  // 対照（バッチ74ピンの維持）：オペランドが [9] のみの形も確定存在になる
  const out2 = await out1("s = {1, 2, 3}\ns.pop()\ns.symmetric_difference_update([9])\nprint(9 in s)\n" + REM(9));
  assert.equal(out2, "True\nremoved9");
});

test("PYENGINE-HASH-R32-07: 二重 pop 後の remove は分岐依存の結果を単一パスで確定表示しない", async () => {
  // 実 CPython：残りが {2} の分岐でのみ成功し、他は KeyError（分岐依存）。
  // アプリは成功／KeyError の両パスを列挙し、どちらか一方を確定表示しない。
  const r = await run("s = {1, 2, 3}\ns.pop()\ns.pop()\n" + REM(2) + "\nprint(len(s))");
  assert.deepEqual(errors(r), []);
  assert.equal(r.paths.length, 2);
  const texts = r.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort();
  assert.ok(texts[0].includes("KeyError2"), texts.join(" / "));
  assert.ok(texts[1].includes("removed2"), texts.join(" / "));
  for (const t of texts) assert.ok(t.includes("実行時に決まる"), t);
  // バッチ78（G05-F3-04 是正に伴うピン追随）：単一 pop の候補 remove も
  // 実 CPython の分岐集合 {成功, KeyError} のとおり分岐として列挙する
  // （バッチ75時点の「単一 pop は従来の作法」ピンは、F3 で過大確定と
  // 裁定されたため追随する）
  const r1 = await run("s = {1, 2, 3}\ns.pop()\n" + REM(2) + "\nprint(len(s))");
  assert.deepEqual(errors(r1), []);
  assert.equal(r1.paths.length, 2);
  const texts1 = r1.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort();
  assert.ok(texts1[0].includes("KeyError2"), texts1.join(" / "));
  assert.ok(texts1[1].includes("removed2"), texts1.join(" / "));
  for (const t of texts1) assert.ok(t.includes("実行時に決まる"), t);
});

test("保持確認: pop 選択モデル（UC-PYENGINE-R23-01）は変更しない", async () => {
  // pop の戻り値・残余の所属は従来どおり未確定表示のまま
  const out = await out1("s = {1, 2, 3}\nx = s.pop()\nprint(x)\nprint(2 in s)\nprint(len(s))");
  assert.ok(out.includes("実行時に決まる"), out);
  assert.ok(out.endsWith("2"), out);
});
