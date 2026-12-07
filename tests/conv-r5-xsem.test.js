// 収束判定ラウンド第4試行 横断レーン XSEM（意味論の横断マトリクス）回帰テスト。
// 角度 A-05（優先順位）/ A-07（条件位置の truthy/falsy）/ A-09（算術意味論）を
// 全種類に新鮮に適用し、実ランタイム・公式仕様で裁定した意味論をピン留めする。
// 一次証拠：
//  - R: 実 R 4.3.3 の直接実行（if (1) は真分岐、while (0) は無実行 等）
//  - Power Fx: 公式 OSS インタプリタ Microsoft.PowerFx.Interpreter 1.8.1 の実測
//    （-2 ^ 2 = -4、2 ^ 3 ^ 2 = 512。Excel の 4 / 64 とは異なる）
//  - ImageJ: 公式マクロ言語ドキュメントの優先順位表（<< は Prec.2 で + の
//    Prec.3 より強い。Java とは異なる）
//  - VBA: MS-VBAL の優先順位（* は Mod より強い、Not は数値にビット演算）
//  - WDL: Microsoft Learn（equals は型変換して比較、strongEquals は型相違でエラー）
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { definition as wdlDefinition } from "../js/types/powerautomatecloud/index.js";

const runBase = async (id, code) => {
  const d = getDefinition(id);
  return d.simulate(code, structuredClone(d.model.defaults));
};
const outs = async (id, code) => {
  const r = await runBase(id, code);
  assert.ok(!r.error, `${id} ${code}: ${JSON.stringify(r.error)}`);
  const p = r.paths[0];
  assert.ok(p && !p.error, `${id} ${code}: ${JSON.stringify(p?.error)}`);
  return p.outputs.map((o) => o.text);
};
const errMsg = async (id, code) => {
  const r = await runBase(id, code);
  const e = r.error || r.paths?.[0]?.error;
  assert.ok(e, `${id} ${code} は停止するはずです`);
  return e.message || String(e);
};

// ---- A-07 是正：R の if / while / if式条件は実 R の asLogical 意味論 ----
for (const [code, expected] of [
  ["if (0) print('yes')", []],
  ["if (1) print('yes')", ['"yes"']],
  ["if (2) print('yes')", ['"yes"']],
  ["if (-1) print('yes')", ['"yes"']],
  ["if (0.5) print('yes')", ['"yes"']],
  ["if (c(1)) print('yes')", ['"yes"']],
  ["if (length(c(1, 2))) print('yes')", ['"yes"']],
  ["x <- 1\nif (x) print('yes')", ['"yes"']],
  ["if ('TRUE') print('yes')", ['"yes"']],
  ["if ('T') print('yes')", ['"yes"']],
  ["if ('false') print('yes')", []],
  ["print(if (1) 2 else 3)", ["2"]],
  ["print(if (0) 2 else 3)", ["3"]],
]) {
  test("XSEM R condition coercion: " + code.replace(/\n/g, " / "), async () => {
    assert.deepEqual(await outs("r", code), expected);
  });
}
test("XSEM R while (0) does not execute its body", async () => {
  assert.deepEqual(await outs("r", "x <- 0\nwhile (0) { x <- 1 }\nprint(x)"), ["0"]);
});
for (const [code, pattern] of [
  ["if (NA) print('yes')", /missing value where TRUE\/FALSE needed/],
  ["if (NaN) print('yes')", /argument is not interpretable as logical/],
  ["if ('x') print('yes')", /argument is not interpretable as logical/],
  ["if (c(TRUE, FALSE)) print('yes')", /the condition has length > 1/],
  ["if (numeric(0)) print('yes')", /argument is of length zero/],
]) {
  test("XSEM R condition errors stay real: " + code, async () => {
    assert.match(await errMsg("r", code), pattern);
  });
}
test("XSEM R condition siblings unchanged: && coerces, ifelse coerces", async () => {
  assert.deepEqual(await outs("r", "print(1 && 1)"), ["TRUE"]);
  assert.deepEqual(await outs("r", "print(ifelse(1, 'a', 'b'))"), ['c("a")']);
});

// ---- A-05：ImageJ の優先順位は公式表（<< が + より強い） ----
for (const [expr, expected] of [
  ["1 << 2 + 1", "5"],
  ["2 + 3 << 1", "8"],
  ["5 & 3 + 1", "2"],
  ["10 - 2 << 1", "6"],
]) {
  test(`XSEM ImageJ precedence: ${expr}`, async () => {
    assert.deepEqual(await outs("imagej", `print(${expr});`), [expected]);
  });
}

// ---- A-05：Power Fx の ^ は右結合で単項マイナスより強い（公式インタプリタ実測） ----
for (const [expr, expected] of [
  ["-2 ^ 2", "-4"],
  ["2 ^ 3 ^ 2", "512"],
  ["2 ^ -2", "0.25"],
  ["(-2) ^ 2", "4"],
]) {
  test(`XSEM PowerFx power: ${expr}`, async () => {
    assert.deepEqual(await outs("powerapps", `Notify(Text(${expr}))`), [expected]);
  });
}

// ---- A-05：VBA（MS-VBAL：* は Mod より強い。Not は数値へのビット演算） ----
for (const [expr, expected] of [
  ["10 Mod 3 * 2", "4"],
  ["Not 0", "-1"],
  ["Not 1", "-2"],
  ["-2 ^ 2", "-4"],
]) {
  test(`XSEM VBA precedence: ${expr}`, async () => {
    assert.deepEqual(
      await outs("vba", `Sub Main()\nDebug.Print ${expr}\nEnd Sub`),
      [expected],
    );
  });
}

// ---- A-05：cmd の set /a（引用形。実 cmd の優先順位：+ は << より強い） ----
for (const [expr, expected] of [
  ["5&3", "1"],
  ["5|3", "7"],
  ["5^3", "6"],
  ["1<<2+1", "8"],
  ["~5", "-6"],
]) {
  test(`XSEM cmd set /a: ${expr}`, async () => {
    assert.deepEqual(
      await outs("cmd", `@echo off\nset /a "x=${expr}"\necho %x%`),
      [expected],
    );
  });
}

// ---- A-09：Python の ** は右結合で単項マイナスより強い ----
for (const [expr, expected] of [
  ["2 ** 3 ** 2", "512"],
  ["-2 ** 2", "-4"],
]) {
  test(`XSEM Python power: ${expr}`, async () => {
    assert.deepEqual(await outs("python", `print(${expr})`), [expected]);
  });
}

// ---- A-06：WDL equals は型変換して比較し、strongEquals は型相違で止まる ----
test("XSEM WDL equals coerces across types (Learn)", async () => {
  const r = await wdlDefinition.simulate(
    "equals(1, '1')",
    structuredClone(wdlDefinition.model.defaults),
  );
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.equal(r.paths[0].vars["結果"], true);
});
test("XSEM WDL strongEquals stops on different types (Learn)", async () => {
  const r = await wdlDefinition.simulate(
    "strongEquals(1, '1')",
    structuredClone(wdlDefinition.model.defaults),
  );
  const e = r.error || r.paths?.[0]?.error;
  assert.ok(e, "strongEquals(1, '1') は停止するはずです");
});
