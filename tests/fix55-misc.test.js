// 修正バッチ55・各言語スモール系レーンの回帰テスト。
// 対象: XFUNC-FX-R12-01（IsNumeric のカンマ位置検証）、IJ-R12-01
// （単項 ! の数値文字列変換）、JS-R12-01（配列状 length の BigInt）、
// VBA-R12-01（々／〆／〇 を含む日本語識別子）、R-R12-01（未知名前付き
// 引数のエラー文言46関数のうち45件。rpart.control は実 R が ... で
// 呑み込む別系統＝U-R12-01 保持のため対象外）、XDATA-R12-01
// （semantics.support の内部監査ジャーゴン残存）。
// 期待値は一次情報で固定した: Power Fx 公式 OSS（IsNumeric は Value
// 変換の成否）、ImageJ 公式 Interpreter.java の getFactor、ECMA-262
// LengthOfArrayLike／実 Node v24.22.1、[MS-VBAL] §3.3.5.1.1、
// 実 R 4.3.3 の全件実測。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definitions, advancedOnlyDefinitions, getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const byId = {};
for (const d of [...definitions, ...advancedOnlyDefinitions]) byId[d.id] = d;
const activated = new Set();

async function run(id, code) {
  const def = byId[id];
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(def);
    if (loaded && (!loaded.failed || !loaded.failed.length)) {
      const merged = mergeCatalog(
        { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
        loaded,
      );
      const em = loaded.engineModule;
      if (em && typeof em.applyAdvancedEngine === "function") {
        const hooked = em.applyAdvancedEngine(def, merged);
        if (hooked && hooked !== def) {
          if (typeof hooked.scan === "function") def.scan = hooked.scan;
          if (typeof hooked.simulate === "function") def.simulate = hooked.simulate;
        }
      }
      def.__catalogReference = merged.reference;
    }
    activated.add(id);
  }
  return def.simulate(code, structuredClone(def.model.defaults));
}
const out0 = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const err0 = (r) => r.error || r.paths?.[0]?.error || null;

/* ---------------- XFUNC-FX-R12-01: IsNumeric のカンマ位置 ---------------- */

const paVal = async (expr) => {
  const r = await run("powerapps", `Set(v, ${expr})`);
  assert.equal(r.error, undefined, `${expr}: ${r.error?.message}`);
  const vals = (r.paths || []).map((p) => p.vars?.v);
  assert.equal(vals.length, 1, expr);
  return vals[0];
};

test("fix55 XFUNC-FX-R12-01: カンマ位置が不正な文字列は IsNumeric が false", async () => {
  for (const s of ["1,", ",123", " ,123", "1,000,", "-,123", "1,,000", "$1,,000", "1.5,5", "1e3,0", "1,000e1,0", "$1,", "1,%"]) {
    assert.equal(await paVal(`IsNumeric("${s}")`), false, s);
  }
});

test("fix55 XFUNC-FX-R12-01: 正当な桁区切り・通貨・百分率は従来どおり true", async () => {
  for (const s of ["1,000", "12,34", "1,2,3", "12,345,678.90", "1,234.5e2", "$1,000", "$ 12.34", "12.34%", "1234"]) {
    assert.equal(await paVal(`IsNumeric("${s}")`), true, s);
  }
  // Value との整合（変換できる文字列だけが true になる）。
  assert.equal(await paVal(`Value("1,000")`), 1000);
});

/* ---------------- IJ-R12-01: 単項 ! の数値文字列変換 ---------------- */

test("fix55 IJ-R12-01: 単項 ! は数値文字列を parseDouble で変換してから判定する", async () => {
  assert.deepEqual(out0(await run("imagej", 'print(!"1");')), ["0"]);
  assert.deepEqual(out0(await run("imagej", 'print(!"0");')), ["1"]);
  assert.deepEqual(out0(await run("imagej", 'print(!"1.0");')), ["0"]);
  assert.deepEqual(out0(await run("imagej", 'print(!"0.0");')), ["1"]);
  assert.deepEqual(out0(await run("imagej", 'print(!"1e0");')), ["0"]);
  assert.deepEqual(out0(await run("imagej", 'print(!"-0");')), ["1"]);
  assert.deepEqual(out0(await run("imagej", 'print(!" 1");')), ["0"]);
  assert.deepEqual(out0(await run("imagej", 's="1"; print(!s);')), ["0"]);
  assert.deepEqual(out0(await run("imagej", 'print(!!"1");')), ["1"]);
  assert.deepEqual(out0(await run("imagej", 'if (!"0") print("T");')), ["T"]);
});

test("fix55 IJ-R12-01: ! に true／false 特別扱いは無く、変換不能・範囲外は実 ImageJ どおりエラー", async () => {
  for (const code of ['print(!"true");', 'print(!"abc");', "print(!2);", "print(!0.5);"]) {
    const e = err0(await run("imagej", code));
    assert.ok(e, code);
    assert.match(e.message, /「!」の相手が 0 か 1 になっていません/, code);
  }
  // 数値 0／1 の従来動作は不変。
  assert.deepEqual(out0(await run("imagej", "print(!0);")), ["1"]);
  assert.deepEqual(out0(await run("imagej", "print(!1);")), ["0"]);
});

/* ---------------- JS-R12-01: 配列状 length の BigInt ---------------- */

test("fix55 JS-R12-01: 配列状オブジェクトの length 位置の BigInt は TypeError", async () => {
  for (const code of [
    "console.log(Array.from({length: 3n}).length)",
    "let n = 3n; console.log(Array.from({length: n}).length)",
    'console.log(Array.from({length: 2n, 0: "a", 1: "b"}).length)',
    "console.log(Uint8Array.from({length: 2n}).length)",
    "console.log(Int8Array.from({length: 1n}).length)",
    "console.log(new Uint8Array({length: 2n}).length)",
  ]) {
    const r = await run("javascript", code);
    const e = err0(r);
    assert.ok(e, code);
    assert.equal(e.category, "TypeError", code);
    assert.match(String(e.message ?? e), /BigInt/, code);
    assert.deepEqual(out0(r), [], code);
  }
});

test("fix55 JS-R12-01: 通常の length・文字列・配列入力は壊れない", async () => {
  assert.deepEqual(out0(await run("javascript", "console.log(Array.from({length: 2}).length)")), ["2"]);
  assert.deepEqual(out0(await run("javascript", 'console.log(Array.from({length: "2"}).length)')), ["2"]);
  assert.deepEqual(out0(await run("javascript", 'console.log(Array.from("ab").length)')), ["2"]);
  assert.deepEqual(out0(await run("javascript", "console.log(Array.from([1, 2]).length)")), ["2"]);
  assert.deepEqual(out0(await run("javascript", "console.log(Uint8Array.from([1, 2]).length)")), ["2"]);
  assert.deepEqual(out0(await run("javascript", "console.log(new Uint8Array({length: 2}).length)")), ["2"]);
});

/* ---------------- VBA-R12-01: 々／〆／〇 を含む識別子 ---------------- */

test("fix55 VBA-R12-01: 々／〆／〇 を含む正当な日本語識別子が受理される", async () => {
  assert.deepEqual(out0(await run("vba", "Dim 人々\n人々 = 3\nDebug.Print 人々")), ["3"]);
  assert.deepEqual(out0(await run("vba", "Dim 時々\n時々 = 4\nDebug.Print 時々")), ["4"]);
  assert.deepEqual(out0(await run("vba", "Dim 佐々木\n佐々木 = 5\nDebug.Print 佐々木")), ["5"]);
  assert.deepEqual(out0(await run("vba", "Dim 野々村\n野々村 = 6\nDebug.Print 野々村")), ["6"]);
  assert.deepEqual(out0(await run("vba", "Dim 等々\n等々 = 7\nDebug.Print 等々")), ["7"]);
  assert.deepEqual(out0(await run("vba", "Dim 〆\n〆 = 8\nDebug.Print 〆")), ["8"]);
  assert.deepEqual(out0(await run("vba", "Dim 締〆\n締〆 = 9\nDebug.Print 締〆")), ["9"]);
  assert.deepEqual(out0(await run("vba", "Dim x〇\nx〇 = 10\nDebug.Print x〇")), ["10"]);
});

test("fix55 VBA-R12-01: 除外すべき句読点・記号の打ち切りは維持される", async () => {
  // U+3001（、）は識別子文字ではないため従来どおり停止する。
  assert.ok(err0(await run("vba", "Dim あ、い\nあ = 1\nDebug.Print あ")));
  // 非文字記号が幻の変数にならないことも維持（fix54 の回帰範囲）。
  assert.ok(err0(await run("vba", "Dim x\nx = 1 + —2\nDebug.Print x")));
  assert.ok(err0(await run("vba", "Dim x\nx = 1 + ・2\nDebug.Print x")));
});

/* ---------------- R-R12-01: 未知名前付き引数の文言 ---------------- */

const rErr = async (code) => {
  const r = await run("r", code);
  const e = err0(r);
  assert.ok(e, code);
  return e.message ?? String(e);
};
const rOut = async (code, expected) => {
  const r = await run("r", code);
  assert.equal(err0(r), null, code);
  assert.deepEqual(out0(r), expected, code);
};

test("fix55 R-R12-01(a): supplied 形16関数は実 R 4.3.3 の文言で停止する", async () => {
  const suppliedX = ["attributes", "unclass", "is.pairlist", "nzchar", "anyNA", "as.complex", "as.double", "as.integer", "as.logical", "dimnames"];
  for (const f of suppliedX)
    assert.equal(await rErr(`print(${f}(.__bogus__ = 1))`), "supplied argument name '.__bogus__' does not match 'x'", f);
  for (const f of ["Arg", "Conj", "Im", "Mod", "Re"])
    assert.equal(await rErr(`print(${f}(.__bogus__ = 1))`), "supplied argument name '.__bogus__' does not match 'z'", f);
  assert.equal(await rErr("print(seq_along(.__bogus__ = 1))"), "supplied argument name '.__bogus__' does not match 'along.with'");
});

test("fix55 R-R12-01(b): unused 形17関数は実 R 4.3.3 の文言で停止する", async () => {
  const unused = ["array2DF", "asplit", "assign", "colnames", "rownames", "exists", "get0", "get", "split", "unsplit", "qr.solve", "addmargins", "cov.wt", "lsfit", "approx", "ksmooth", "spline"];
  for (const f of unused)
    assert.equal(await rErr(`print(${f}(.__bogus__ = 1))`), "unused argument (.__bogus__ = 1)", f);
});

test("fix55 R-R12-01(c): missing 形10関数は実 R 4.3.3 の文言で停止する", async () => {
  const missing = [
    ["log", "x"], ["chol", "x"], ["diff", "x"], ["merge", "x"], ["sequence", "nvec"],
    ["apply", "FUN"], ["sapply", "FUN"], ["vapply", "FUN"], ["tapply", "INDEX"], ["combn", "m"],
  ];
  for (const [f, formal] of missing)
    assert.equal(await rErr(`print(${f}(.__bogus__ = 1))`), `argument "${formal}" is missing, with no default`, f);
});

test("fix55 R-R12-01(d): glm.control／nls.control は値つき unused 形式", async () => {
  assert.equal(await rErr("print(glm.control(.__bogus__ = 1))"), "unused argument (.__bogus__ = 1)");
  assert.equal(await rErr("print(nls.control(.__bogus__ = 1))"), "unused argument (.__bogus__ = 1)");
});

test("fix55 R-R12-01: 対象関数の正常系は壊れない", async () => {
  await rOut("print(attributes(x = 1:3))", ["NULL"]);
  await rOut("print(seq_along(1:3))", ["c(1, 2, 3)"]);
  await rOut("print(seq_along(along.with = 1:2))", ["c(1, 2)"]);
  await rOut('print(combn(1:3, 2, FUN = "sum"))', ["c(3, 4, 5)"]);
  await rOut('print(apply(matrix(1:4, 2), 2, "sum"))', ["c(3, 7)"]);
  await rOut('print(sapply(1:2, "sqrt"))', ["c(1, 1.4142135623730951)"]);
  await rOut('print(tapply(1:4, c(1, 1, 2, 2), "sum"))', ["c(1 = 3, 2 = 7)"]);
  await rOut("print(Arg(1))", ["c(0)"]);
  await rOut("print(as.double(1))", ["c(1)"]);
  await rOut("print(glm.control()$maxit)", ["25"]);
  await rOut("print(chol(matrix(2, 1, 1)))", ["matrix(c(1.4142135623730951), nrow = 1, ncol = 1)"]);
  await rOut("print(diff(c(1, 2, 4)))", ["c(1, 2)"]);
  await rOut("print(log(1))", ["c(0)"]);
});

/* ---------------- XDATA-R12-01: semantics のジャーゴン残存 ---------------- */

test("fix55 XDATA-R12-01: 全種類の semantics 文面に内部監査ジャーゴンが残らない", async () => {
  const jargon = ["拡張フェーズ", "統合バッチ", "修正バッチ", "収束判定ラウンド", "収束ラウンド", "CONV-", "基盤要請", "EXP2", "棚卸し", "報告書に記録", "報告書に記載", "報告書に明記", "プローブを通した"];
  for (const def of [...definitions, ...advancedOnlyDefinitions]) {
    const s = def.semantics ?? {};
    const text = `${s.description ?? ""}\n${s.support ?? ""}`;
    for (const j of jargon)
      assert.ok(!text.includes(j), `${def.id} の semantics に "${j}" が残存`);
  }
  // 数値自体（137件／116件）は実測と一致するため変更しない。
  const pac = getDefinition("powerautomatecloud");
  assert.match(pac.semantics.support, /全137件のうち116件/);
});
