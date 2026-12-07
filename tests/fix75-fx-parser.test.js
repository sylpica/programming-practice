// 修正バッチ75・FX-PARSER レーン（fix75-fx-parser）回帰テスト
// 対象（第31試行 XFUNC-FX、証跡 work/conv-r32-evidence/XFUNC-FX.md §1 が正本）:
// - XFUNC-FX-R32-01（P2）: 文字列リテラルちょうど "<eof>" を含む式が、
//   共有字句解析器（js/core/script.js）の主項読み（expr() 先頭、証跡の
//   primary()）の `if (t.v === "<eof>")` に種別ガードが無いため終端
//   トークンと誤認され、妥当なプログラム全体が「式が途中で終わって
//   います」の虚偽原因で停止していた。peek() には文字列トークンを
//   構造記号と一致させないガードが既にある（"{" リテラル誤認の根治）。
//   是正は主項読みにも同種の種別ガード（t.k !== "string"）を付ける。
// 固定する範囲:
// - Power Fx 表面の再現9形（代入値・関数引数・連結・比較・条件の
//   primary 位置全般）が虚偽停止せず正しく評価されること。
// - 対照4形（"<eof>x"／"x<eof>"／"eof"／"<EOF>"）の従来挙動が不変。
// - 本物の終端（式の途中終了）の検出が弱まらないこと（絶対条件）。
// - 共有パーサを使う他方言（parseExpression の fx／python／csharp／
//   js／c／cpp／r と、フルプログラム表面の python／javascript／
//   csharp／r／vba）でも "<eof>" リテラルが通り、途中終了は検出
//   されること（横断確認）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { parseExpression } from "../js/core/script.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded?.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}

const paDef = await ready("powerapps");
const LIFT = { operations: 100000000, milliseconds: 120000 };
const paModel = () => {
  const m = structuredClone(paDef.model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};
const paRun = (code) => paDef.simulate(code, paModel(), LIFT);
const paErrs = (r) => [r.error?.message, ...(r.paths || []).map((p) => p.error?.message)].filter(Boolean);
const EOF_MSG = "式が途中で終わっています";
const directY = async (code) => {
  const r = await paRun(code);
  assert.deepEqual(paErrs(r), [], code);
  return (r.paths || []).map((p) => p.vars?.y);
};

/* ================= R32-01 再現9形（是正の固定） ================= */

test("R32-01: Set(y, \"<eof>\") が文字列として代入される", async () => {
  assert.deepEqual(await directY('Set(y, "<eof>")'), ["<eof>"]);
});

test("R32-01: Len(\"<eof>\") = 5（関数引数位置）", async () => {
  assert.deepEqual(await directY('Set(y, Len("<eof>"))'), [5]);
});

test("R32-01: \"<eof>\" & \"a\" の連結", async () => {
  assert.deepEqual(await directY('Set(y, "<eof>" & "a")'), ["<eof>a"]);
});

test("R32-01: Value(\"<eof>\") は虚偽のパース停止でなく本来の変換エラーになる", async () => {
  const r = await paRun('Set(y, Value("<eof>"))');
  const errs = paErrs(r);
  assert.ok(!errs.some((m) => m.includes(EOF_MSG)), JSON.stringify(errs));
  assert.deepEqual(errs, ["Value：数値へ変換できません"]);
});

test("R32-01: IsError(Error(\"<eof>\")) = true（例外生成まで到達する）", async () => {
  assert.deepEqual(await directY('Set(y, IsError(Error("<eof>")))'), [true]);
});

test("R32-01: If(\"<eof>\" = \"<eof>\", ...) の条件位置と比較被演算子", async () => {
  assert.deepEqual(await directY('If("<eof>" = "<eof>", Set(y, 1), Set(y, 2))'), [1]);
});

test("R32-01: Upper(\"<eof>\") = \"<EOF>\"", async () => {
  assert.deepEqual(await directY('Set(y, Upper("<eof>"))'), ["<EOF>"]);
});

test("R32-01: \"<eof>\" & \"<eof>\"（両被演算子がリテラル）", async () => {
  assert.deepEqual(await directY('Set(y, "<eof>" & "<eof>")'), ["<eof><eof>"]);
});

test("R32-01: If(\"<eof>\" <> \"x\", 1, 2) の不等比較", async () => {
  assert.deepEqual(await directY('Set(y, If("<eof>" <> "x", 1, 2))'), [1]);
});

/* ================= 対照4形（従来挙動の不変） ================= */

test("R32-01 対照: \"<eof>x\"／\"x<eof>\"／\"eof\"／\"<EOF>\" は従来どおり", async () => {
  assert.deepEqual(await directY('Set(y, "<eof>x")'), ["<eof>x"]);
  assert.deepEqual(await directY('Set(y, "x<eof>")'), ["x<eof>"]);
  assert.deepEqual(await directY('Set(y, "eof")'), ["eof"]);
  assert.deepEqual(await directY('Set(y, "<EOF>")'), ["<EOF>"]);
});

/* ================= 本物の終端の検出（弱めないこと） ================= */

test("R32-01 終端: FX の途中終了式は従来どおり名指しで停止する", async () => {
  for (const code of ["Set(y, 1 +", "Set(y,", "Set(y, Len("]) {
    const errs = paErrs(await paRun(code));
    assert.ok(
      errs.some((m) => m.includes(EOF_MSG)),
      `${code} -> ${JSON.stringify(errs)}`,
    );
  }
});

/* ================= 共有パーサ横断（parseExpression） ================= */

const DIALECTS = ["fx", "python", "csharp", "js", "c", "cpp", "r"];

test("R32-01 横断: 全方言で \"<eof>\" が文字列リテラルとして読める", () => {
  for (const d of DIALECTS) {
    const a = parseExpression('"<eof>"', d);
    assert.equal(a.k, "literal", d);
    assert.equal(a.value, "<eof>", d);
  }
});

test("R32-01 横断: 全方言で途中終了（1 +）の検出が弱まらない", () => {
  for (const d of DIALECTS) {
    assert.throws(() => parseExpression("1 +", d), new RegExp(EOF_MSG), d);
  }
});

test("R32-01 横断: 複合式の被演算子位置でも \"<eof>\" が通る", () => {
  // fx は連結が &、他方言は + で代表させる
  const fx = parseExpression('"<eof>" & "a"', "fx");
  assert.equal(fx.k, "binary");
  for (const d of ["python", "csharp", "js", "c", "cpp", "r"]) {
    const a = parseExpression('"<eof>" + "a"', d);
    assert.equal(a.k, "binary", d);
  }
});

/* ================= 他方言フルプログラム表面 ================= */

const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;

test("R32-01 横断: python のフルプログラムで \"<eof>\" リテラルと終端検出", async () => {
  const d = await ready("python");
  const run = (code) => d.simulate(code, structuredClone(d.model.defaults));
  const ok = await run('y = "<eof>"');
  assert.equal(errOf(ok), null);
  assert.deepEqual((ok.paths || []).map((p) => p.vars?.y), ["'<eof>'"]);
  const okCat = await run('y = "<eof>" + "a"');
  assert.equal(errOf(okCat), null);
  assert.deepEqual((okCat.paths || []).map((p) => p.vars?.y), ["'<eof>a'"]);
  const truncated = await run("y = 1 +");
  assert.ok(errOf(truncated), "途中終了はエラーで停止しなければならない");
});

test("R32-01 横断: javascript のフルプログラムで \"<eof>\" リテラルと終端検出", async () => {
  const d = await ready("javascript");
  const run = (code) => d.simulate(code, structuredClone(d.model.defaults));
  const ok = await run('let y = "<eof>";');
  assert.equal(errOf(ok), null);
  assert.deepEqual((ok.paths || []).map((p) => p.vars?.y), ["<eof>"]);
  const okCat = await run('let y = "<eof>" + "a";');
  assert.equal(errOf(okCat), null);
  assert.deepEqual((okCat.paths || []).map((p) => p.vars?.y), ["<eof>a"]);
  const truncated = await run("let y = 1 +");
  assert.ok(errOf(truncated)?.includes(EOF_MSG), JSON.stringify(errOf(truncated)));
});

test("R32-01 横断: csharp のフルプログラムで \"<eof>\" リテラルと終端検出", async () => {
  const d = await ready("csharp");
  const run = (code) => d.simulate(code, structuredClone(d.model.defaults));
  const ok = await run('string y = "<eof>";');
  assert.equal(errOf(ok), null);
  assert.deepEqual((ok.paths || []).map((p) => p.vars?.y), ["<eof>"]);
  const truncated = await run("int y = 1 +");
  assert.ok(errOf(truncated)?.includes(EOF_MSG), JSON.stringify(errOf(truncated)));
});

test("R32-01 横断: r／vba のフルプログラムで \"<eof>\" リテラルが通る", async () => {
  const rd = await ready("r");
  const rRun = (code) => rd.simulate(code, structuredClone(rd.model.defaults));
  const rOk = await rRun('y <- "<eof>"');
  assert.equal(errOf(rOk), null);
  assert.deepEqual((rOk.paths || []).map((p) => p.vars?.y), ["<eof>"]);
  const rTrunc = await rRun("y <- 1 +");
  assert.ok(errOf(rTrunc)?.includes(EOF_MSG), JSON.stringify(errOf(rTrunc)));

  const vd = await ready("vba");
  const vRun = (code) => vd.simulate(code, structuredClone(vd.model.defaults));
  const vOk = await vRun('y = "<eof>"');
  assert.equal(errOf(vOk), null);
  assert.deepEqual((vOk.paths || []).map((p) => p.vars?.y), ["<eof>"]);
  const vTrunc = await vRun("y = 1 +");
  assert.ok(errOf(vTrunc), "途中終了はエラーで停止しなければならない");
});
