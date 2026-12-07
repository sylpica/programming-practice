// 修正バッチ76・FX レーン（fix76-fx）回帰テスト
// 対象（集中ラウンド F1、証跡 work/focus-f1-evidence/XFUNC-FX.md §1／§4、
// 統合報告書 MUSE-CONV-R32-FOCUS-F1 §2 の XFUNC-FX 節が正本）:
// - XFUNC-FX-F1-01（P3）: 共有パーサ（js/core/script.js）の文解析
//   （simple()）の終端検査群が次トークンの生値 .v を "<eof>" 含みリスト
//   と照合しており種別ガードが無かったため、区切り（;）を欠いた後続の
//   文字列リテラルちょうど "<eof>" が終端として黙って受理され、
//   `Set(y, 1) "<eof>"` がエラーなしで実行され、後続文まで実行されて
//   いた（対照の "x"／5 の並置は正直に停止する非対称）。
//   バッチ75の是正（主項読みへの種別ガード）は parseExpression 経路と
//   主項位置を固定したが、文レベルの並置検出には届いていなかった。
// 是正: simple() の終端検査群（宣言・分割代入・代入・カンマ式・式文の
//   9箇所）を、peek() と同種の種別ガードを持つ atStmtEnd() 経由に統一
//   し、文字列トークンを決して終端とみなさない。本物の終端トークンは
//   k を持たないため終端検出自体は不変。
// 固定する範囲:
// - FX 表面で "<eof>" 並置（後続文あり含む）が停止し、実行されない。
// - 同機構の ";"／"}" リテラル並置も停止する（従来は同じく無言受理）。
// - 対照 "x"／5 並置の停止、区切りありの "<eof>" 式文、通常の文の
//   連続・文字列リテラルの通常使用、本物の終端検出が不変。
// - 7方言（fx／python／csharp／js／c／cpp／r）のプログラム実行で
//   正常な文の連続・文字列の通常使用が不変で、文レベル並置は停止する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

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

/* ================= F1-01 再現形（是正の固定） ================= */

test("F1-01: Set(y, 1) \"<eof>\" の並置は停止し実行されない", async () => {
  const r = await paRun('Set(y, 1) "<eof>"');
  assert.ok(paErrs(r).length > 0, "区切りなしの並置はエラーで停止しなければならない");
  assert.ok(!(r.paths || []).some((p) => p.vars?.y !== undefined), "y が設定されてはならない");
});

test("F1-01: Set(y, 1) \"<eof>\"; Set(y, 2) は後続文まで実行されない", async () => {
  const r = await paRun('Set(y, 1) "<eof>"; Set(y, 2)');
  assert.ok(paErrs(r).length > 0, "並置で停止し、後続文へ進んではならない");
  assert.ok(!(r.paths || []).some((p) => p.vars?.y !== undefined), "y が設定されてはならない");
});

test("F1-01: 終端文字列と同内容のリテラル並置（\";\"／\"}\"）も停止する", async () => {
  for (const lit of ['";"', '"}"', '")"', '"else"']) {
    const r = await paRun(`Set(y, 1) ${lit}`);
    assert.ok(paErrs(r).length > 0, `${lit} の並置は停止しなければならない`);
  }
});

/* ================= 対照（従来挙動の不変） ================= */

test("F1-01 対照: \"x\"／5 の並置は従来どおり停止する", async () => {
  for (const code of ['Set(y, 1) "x"', "Set(y, 1) 5"]) {
    const r = await paRun(code);
    assert.ok(paErrs(r).some((m) => m.includes("この構文は説明に対応していません")), code);
  }
});

test("F1-01 対照: 区切りありの \"<eof>\" 式文は合法のまま", async () => {
  const r = await paRun('Set(y, 1); "<eof>"');
  assert.deepEqual(paErrs(r), []);
  assert.deepEqual((r.paths || []).map((p) => p.vars?.y), [1]);
});

test("F1-01 対照: 正常な文の連続と文字列リテラルの通常使用は不変", async () => {
  const seq = await paRun("Set(y, 1); Set(y, 2)");
  assert.deepEqual(paErrs(seq), []);
  assert.deepEqual((seq.paths || []).map((p) => p.vars?.y), [2]);
  const nl = await paRun("Set(y, 1)\nSet(y, 2)");
  assert.deepEqual(paErrs(nl), []);
  assert.deepEqual((nl.paths || []).map((p) => p.vars?.y), [2]);
  const lit = await paRun('Set(y, "<eof>")');
  assert.deepEqual(paErrs(lit), []);
  assert.deepEqual((lit.paths || []).map((p) => p.vars?.y), ["<eof>"]);
});

/* ================= 本物の終端の検出（弱めないこと） ================= */

test("F1-01 終端: FX の途中終了式は従来どおり名指しで停止する", async () => {
  for (const code of ["Set(y, 1 +", "Set(y,", "Set(y, Len("]) {
    const errs = paErrs(await paRun(code));
    assert.ok(errs.some((m) => m.includes(EOF_MSG)), `${code} -> ${JSON.stringify(errs)}`);
  }
});

/* ================= 7方言プログラム実行の回帰 ================= */

const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const runWith = async (id, code) => {
  const d = await ready(id);
  return d.simulate(code, structuredClone(d.model.defaults));
};

test("F1-01 横断 python: 文の連続・文字列の通常使用は不変、並置は停止", async () => {
  assert.equal(errOf(await runWith("python", 'y = "<eof>"')), null);
  const seq = await runWith("python", "y = 1\nz = 2");
  assert.equal(errOf(seq), null);
  assert.ok(errOf(await runWith("python", 'y = 1 "<eof>"')), "並置は停止しなければならない");
});

test("F1-01 横断 javascript: 宣言・代入の並置が停止し、正常形は不変", async () => {
  const ok = await runWith("javascript", 'let y = "<eof>";');
  assert.equal(errOf(ok), null);
  assert.deepEqual((ok.paths || []).map((p) => p.vars?.y), ["<eof>"]);
  const seq = await runWith("javascript", "let y = 1; let z = 2;");
  assert.equal(errOf(seq), null);
  assert.ok(errOf(await runWith("javascript", 'let y = 1 "<eof>";')), "宣言の並置は停止しなければならない");
  assert.ok(errOf(await runWith("javascript", 'y = 1 "<eof>"')), "代入の並置は停止しなければならない");
});

test("F1-01 横断 csharp／c／cpp: 文の連続・文字列の通常使用は不変、並置は停止", async () => {
  for (const id of ["csharp", "c", "cpp"]) {
    const seq = await runWith(id, "int y = 1; int z = 2;");
    assert.equal(errOf(seq), null, id);
    assert.ok(errOf(await runWith(id, 'int y = 1 "<eof>";')), `${id}: 並置は停止しなければならない`);
  }
  const ok = await runWith("csharp", 'string y = "<eof>";');
  assert.equal(errOf(ok), null);
  assert.deepEqual((ok.paths || []).map((p) => p.vars?.y), ["<eof>"]);
});

test("F1-01 横断 r: 代入の並置が停止し、正常形は不変", async () => {
  const ok = await runWith("r", 'y <- "<eof>"');
  assert.equal(errOf(ok), null);
  assert.deepEqual((ok.paths || []).map((p) => p.vars?.y), ["<eof>"]);
  const seq = await runWith("r", "y <- 1\nz <- 2");
  assert.equal(errOf(seq), null);
  assert.ok(errOf(await runWith("r", 'y <- 1 "<eof>"')), "並置は停止しなければならない");
});
