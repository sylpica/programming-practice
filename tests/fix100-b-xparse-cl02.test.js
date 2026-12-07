import { test } from "node:test";
import assert from "node:assert/strict";
import { parseExpression } from "../js/core/script.js";
import { getDefinition } from "../js/types/registry.js";

// バッチ100 クラスタB: XPARSE 家族（F24B-03＋float+LL 13形）＋ CL-02（前置 ++/--）。
// オラクルは実 g++ 13.3.0（CP0-X 裁定証跡）と実 Node の意味論。

test("fix100-b XPARSE: 8進+LL は実値 8／15（誤値 10／17 を是正）", () => {
  for (const d of ["c", "cpp"]) {
    assert.equal(parseExpression("010LL", d).value, 8);
    assert.equal(parseExpression("017LL", d).value, 15);
    assert.equal(parseExpression("010ll", d).value, 8);
    assert.equal(parseExpression("010", d).value, 8);
    assert.equal(parseExpression("0LL", d).value, 0);
  }
});

test("fix100-b XPARSE: float+LL 13形は全て拒否（式中形を含む）", () => {
  const forms = ["1.5LL", "5e2LL", "2.5ll", "2.5LL", "1.5Ll", "1.5lL", "5E2LL", ".5LL", "5.LL", "1.5e-2LL", "1.5LL + 1", "(1.5LL)"];
  for (const d of ["c", "cpp"]) for (const f of forms)
    assert.throws(() => parseExpression(f, d), /数値リテラルの書き方が不正です/, `${d} ${f}`);
});

test("fix100-b XPARSE: 正当形は保持（long double 単独 l／整数+LL／不正8進の拒否）", () => {
  for (const d of ["c", "cpp"]) {
    assert.equal(parseExpression("1.5L", d).value, 1.5);
    assert.equal(parseExpression("1.5l", d).value, 1.5);
    assert.equal(parseExpression("5e2L", d).value, 500);
    assert.equal(parseExpression("1LL", d).value, 1);
    assert.equal(parseExpression("42LL", d).value, 42);
    assert.equal(parseExpression("1.5f", d).value, 1.5);
    assert.throws(() => parseExpression("018", d), /不正な8進数リテラル/);
    assert.throws(() => parseExpression("018LL", d), /不正な8進数リテラル/);
  }
});

const js = getDefinition("javascript");
const runJs = async (code) => js.simulate(code, structuredClone(js.model.defaults));
const outOf = async (code) => {
  const r = await runJs(code);
  assert.ok(!r.error, JSON.stringify(r.error));
  const p = r.paths[0];
  assert.ok(!p.error, JSON.stringify(p.error));
  return p.outputs.filter(o => o.channel === "console.log").map(o => String(o.value ?? o.text ?? o.message));
};

test("fix100-b CL-02: 前置 ++/-- が動作する（文・式中・添字・メンバ）", async () => {
  assert.deepEqual(await outOf("let x = 5; ++x; console.log(x);"), ["6"]);
  assert.deepEqual(await outOf("let x = 5; --x; console.log(x);"), ["4"]);
  assert.deepEqual(await outOf("let x = 5; console.log(++x); console.log(x);"), ["6", "6"]);
  assert.deepEqual(await outOf("let a = [10, 20]; ++a[0]; console.log(a[0]);"), ["11"]);
  assert.deepEqual(await outOf("let o = { n: 1 }; ++o.n; console.log(o.n);"), ["2"]);
  assert.deepEqual(await outOf("let x = 5; let y = ++x + 1; console.log(y);"), ["7"]);
});

test("fix100-b CL-02: 後置形は保持され、前置の不正対象は名指しで弾く", async () => {
  assert.deepEqual(await outOf("let x = 5; console.log(x++); console.log(x);"), ["5", "6"]);
  const r = await runJs("let x = 5; ++x++; console.log(x);");
  assert.ok(JSON.stringify(r).includes("代入先が不正です"), JSON.stringify(r).slice(0, 300));
});
