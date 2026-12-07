import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ78 フィニッシャー「fix78-g04fix」の回帰テスト
// （pyhash-func コミット 21d349b の G05-F3-04 是正＝候補 remove の列挙条件を
// pop 2回以上から1回以上へ拡大、が fix71／fix72 の G04 ピン3件と衝突した件）。
// 裁定：3ピンの形状と G05-F3-04 の形状は字句（候補リテラル・変数名）を除き
// 同一であり、実 CPython 3.12.3 の分岐列挙（pop の全選択肢）ではいずれも
// {成功, KeyError} の分岐依存、宣言モデル UC-PYENGINE-R23-01 も「候補要素
// への操作は分岐列挙が正しい」と定める。よって製品側の列挙是正は正しく、
// 旧来の単一パス固定だった G04 ピン側を列挙形へ追随させた（本ファイルは
// その列挙形と、F3-04(a) のカバー剪定が効くべき／効いてはいけない形状の
// 境界を固定する）。
// 期待値はすべて実 CPython 3.12.3 の分岐シミュレーション実測に基づく。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const pathTexts = (r) => r.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort();
const UNK = "実行時に決まる：値";

test("G04FIX-1: 候補への remove は単一 pop でも分岐列挙される（3ピンの形状）", async () => {
  // 具体状態経路（fix71 M2 の形状）：try 内の remove(候補)
  const codeA = "s = {1, 2, 3}\nv = s.pop()\ntry:\n    s.remove(2)\n    print('removed', len(s))\nexcept KeyError:\n    print('KeyError')";
  const rA = await run(codeA);
  assert.deepEqual(errors(rA), [], codeA);
  assert.equal(rA.paths.length, 2, codeA);
  assert.deepEqual(pathTexts(rA), ["KeyError", `removed ${UNK}`]);
  // G05-F3-04 の形状（候補リテラル違いのみ）も同じ列挙で、後続の所属は両パス False
  const codeB = "s={1,2,3}\nx=s.pop()\ntry:\n    s.remove(1)\n    print('removed1')\nexcept KeyError:\n    print('KeyError1')\nprint(x in s)";
  const rB = await run(codeB);
  assert.deepEqual(errors(rB), [], codeB);
  assert.equal(rB.paths.length, 2, codeB);
  assert.deepEqual(pathTexts(rB), ["KeyError1\nFalse", "removed1\nFalse"]);
  // taint 経路（fix72 の形状）：候補接触 add(3) の後でも列挙は保たれる
  const codeC = "s = {1, 2, 3}\nv = s.pop()\ns.add(3)\ntry:\n    s.remove(2)\n    print('removed', len(s))\nexcept KeyError:\n    print('KeyError')";
  const rC = await run(codeC);
  assert.deepEqual(errors(rC), [], codeC);
  assert.equal(rC.paths.length, 2, codeC);
  assert.deepEqual(pathTexts(rC), ["KeyError", `removed ${UNK}`]);
});

test("G04FIX-2: 候補への素の remove は成功パスと未捕捉 KeyError パスの列挙になる", async () => {
  // fix71 M2 の try なし形／fix72 の remove 接触形。実分岐列挙どおり、
  // pop が候補を取り出した分岐でのみ KeyError になる（単独の虚偽エラーでも
  // 単独の虚偽成功でもない）。
  const codeA = "s = {1, 2, 3}\nv = s.pop()\ns.remove(2)\nprint('ok')";
  const rA = await run(codeA);
  assert.equal(rA.paths.length, 2, codeA);
  assert.deepEqual(pathTexts(rA), ["", "ok"]);
  assert.equal(rA.paths.map((p) => p.error).filter(Boolean).length, 1, codeA);
  // remove 接触の後に不在要素を remove すると、成功パスでは捕捉 KeyError、
  // 失敗パスでは接触自体の未捕捉 KeyError（9 の不在確定は両分岐で不変）
  const codeB = "s = {1, 2, 3}\nv = s.pop()\ns.remove(2)\ntry:\n    s.remove(9)\n    print('removed9')\nexcept KeyError:\n    print('KeyError9')";
  const rB = await run(codeB);
  assert.equal(rB.paths.length, 2, codeB);
  assert.deepEqual(pathTexts(rB), ["", "KeyError9"]);
  assert.equal(rB.paths.map((p) => p.error).filter(Boolean).length, 1, codeB);
  // 対照：候補でも追加要素でもない要素の remove は接触形によらず決定的 KeyError
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns.add(3)\ntry:\n    s.remove(9)\n    print('removed9')\nexcept KeyError:\n    print('KeyError9')"), "KeyError9");
  assert.equal(await out1("s = {1, 2, 3}\nv = s.pop()\ns.discard(2)\ntry:\n    s.remove(9)\n    print('removed9')\nexcept KeyError:\n    print('KeyError9')"), "KeyError9");
});

test("G04FIX-3: F3-04(a) のカバー剪定は分岐非依存に exact な形状でのみ効く", async () => {
  // 剪定が効くべき形状：値ベース再追加→同値の discard／remove で、カバー関係は
  // pop の選択によらず exact（全分岐で再追加値が消える）ため確定 False
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns.discard(1)\nprint(x in s)"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns.remove(1)\nprint(x in s)"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.update({1})\ns.discard(1)\nprint(x in s)"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns.discard(1)\ns.add(1)\ns.discard(1)\nprint(x in s)"), "False");
  // 剪定が効いてはいけない形状：部分カバー（候補の一部だけ再追加）は未確定のまま
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.update({1})\nprint(x in s)"), UNK);
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\nprint(x in s)"), UNK);
});

test("G04FIX-4: カバー剪定後も候補の存在の分岐依存は列挙のまま保たれる", async () => {
  // add(1)→discard(1) の剪定で x の所属は確定 False になるが、無関係な候補 2 の
  // 存在は pop 選択に分岐依存したままであり、remove(2) は列挙され続ける
  // （実分岐列挙：pop=2 の分岐でのみ KeyError、x in s は全分岐 False）。
  const code = "s={1,2,3}\nx=s.pop()\ns.add(1)\ns.discard(1)\ntry:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')\nprint(x in s)";
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 2, code);
  assert.deepEqual(pathTexts(r), ["KeyError2\nFalse", "removed2\nFalse"]);
  // remove 経由の剪定でも同じ
  const code2 = "s={1,2,3}\nx=s.pop()\ns.add(1)\ns.remove(1)\ntry:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')";
  const r2 = await run(code2);
  assert.deepEqual(errors(r2), [], code2);
  assert.equal(r2.paths.length, 2, code2);
  assert.deepEqual(pathTexts(r2), ["KeyError2", "removed2"]);
});
