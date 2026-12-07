// CONV-R10-XPLAT（収束判定ラウンド第9試行 XPLAT レーン）修正バッチ53の
// 回帰テスト。監査報告書 work/conv-r10-evidence/XPLAT.md の新規欠陥
// XPLAT-01〜XPLAT-10 の是正を固定する。期待値は実ランタイム
// （CPython 3.12.3／Node v24／実 R 4.3.3／GCC・dotnet）と一次情報
// （MS-VBAL、PowerShell 言語仕様、RFC 8259、ECMAScript、Power Fx 文法）
// に基づく。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { definitions, advancedOnlyDefinitions } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const byId = {};
for (const d of [...definitions, ...advancedOnlyDefinitions]) byId[d.id] = d;
const activated = new Set();

async function run(id, code, modelOverride) {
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
    }
    activated.add(id);
  }
  const model = modelOverride ?? structuredClone(def.model.defaults);
  return def.simulate(code, model);
}
const out0 = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const err0 = (r) => r.error || r.paths?.[0]?.error || null;

/* ---------------- XPLAT-01: Python ネイティブ定数・クラス属性の C-14 漏れ ---------------- */

test("XPLAT-01 module constant attrsBag does not leak across runs (reprlib)", async () => {
  await run("python", "import reprlib\nreprlib.aRepr._xplat_c14 = 777");
  const r = await run("python", "import reprlib\nprint(hasattr(reprlib.aRepr, '_xplat_c14'))");
  assert.deepEqual(out0(r), ["False"]);
});

test("XPLAT-01 branch-crossing: write in taken branch is invisible in the other path", async () => {
  const r = await run(
    "python",
    "import reprlib\nx = input()\nif x == 'a':\n    reprlib.aRepr._br_leak = 1\nprint(hasattr(reprlib.aRepr, '_br_leak'))",
  );
  const outs = (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join(""));
  assert.ok(outs.includes("True"), `taken path: ${JSON.stringify(outs)}`);
  assert.ok(outs.includes("False"), `untaken path: ${JSON.stringify(outs)}`);
});

test("XPLAT-01 enum member / typing singleton / class attr do not leak across runs", async () => {
  await run("python", "import calendar\ncalendar.JANUARY._zz = 5");
  assert.deepEqual(out0(await run("python", "import calendar\nprint(hasattr(calendar.JANUARY, '_zz'))")), ["False"]);
  await run("python", "import typing\ntyping.Any._zz = 5");
  assert.deepEqual(out0(await run("python", "import typing\nprint(hasattr(typing.Any, '_zz'))")), ["False"]);
  await run("python", "import inspect\ninspect.Parameter.POSITIONAL_ONLY._zz = 5");
  assert.deepEqual(out0(await run("python", "import inspect\nprint(hasattr(inspect.Parameter.POSITIONAL_ONLY, '_zz'))")), ["False"]);
});

test("XPLAT-01 attribute written and read within one run still works", async () => {
  const r = await run("python", "import reprlib\nreprlib.aRepr._tmp = 42\nprint(reprlib.aRepr._tmp)");
  assert.deepEqual(out0(r), ["42"]);
});

/* ---------------- XPLAT-02: JS Symbol の C-14 漏れ ---------------- */

test("XPLAT-02 Symbol.for property write is ignored (real non-strict semantics), no cross-run leak", async () => {
  const w = await run("javascript", 'const s = Symbol.for("c14_prop_test"); s.leaked = "DIRTY"; console.log(s.leaked);');
  assert.deepEqual(out0(w), ["undefined"]);
  const r = await run("javascript", 'const s = Symbol.for("c14_prop_test"); console.log(s.leaked);');
  assert.deepEqual(out0(r), ["undefined"]);
});

test("XPLAT-02 well-known symbol property write does not leak across runs", async () => {
  await run("javascript", 'const it = Symbol.iterator; it.leaked = "DIRTY";');
  const r = await run("javascript", "const it = Symbol.iterator; console.log(it.leaked);");
  assert.deepEqual(out0(r), ["undefined"]);
});

test("XPLAT-02 Symbol.for identity and description are preserved", async () => {
  assert.deepEqual(out0(await run("javascript", 'console.log(Symbol.for("k") === Symbol.for("k"));')), ["true"]);
  assert.deepEqual(out0(await run("javascript", 'console.log(Symbol.for("k").description);')), ["k"]);
});

/* ---------------- XPLAT-03: 擬似言語の sourceFailure 引数誤り ---------------- */

test("XPLAT-03 pseudo deep nesting returns a real error message (not undefined)", async () => {
  const r = await run("pseudo", "整数型: x ← " + "(".repeat(1500) + "1" + ")".repeat(1500) + "\nx を出力");
  assert.ok(r.error, "error should be present");
  assert.equal(typeof r.error.message, "string");
  // バッチ53統合裁定：XPLAT 単独ツリーでは深い入れ子がホストのスタック
  // オーバーフロー経由で「値が大きすぎて…」に変換されていたが、併合後は
  // SMALL-REST SR-27 が新設した明示的な深さ上限（LIMITS.depth）が先に
  // 働き、設計どおりの精密な文言で決定的に止まる。XPLAT-03 の本質は
  // 「文言が undefined でなく実在すること」であり、その検証は維持する。
  assert.ok(r.error.message.includes("式の入れ子が深すぎます"), r.error.message);
});

test("XPLAT-03 pseudo long addition chain returns a real error message", async () => {
  const r = await run("pseudo", "整数型: x ← " + Array(1500).fill("1").join("+") + "\nx を出力");
  assert.ok(r.error && typeof r.error.message === "string" && r.error.message.length > 0);
});

test("XPLAT-03 pseudo normal program still runs", async () => {
  const r = await run("pseudo", "整数型: x ← 1 ＋ 2\nx を出力");
  assert.deepEqual(out0(r), ["3"]);
});

/* ---------------- XPLAT-04: VBA 貼り付け文字の幻の変数 ---------------- */

test("XPLAT-04 VBA paste characters are named errors, not phantom variables", async () => {
  for (const ch of ["−", "­", "‎", "‏", " ", " "]) {
    const r = await run("vba", `Dim x\nx = 1 + ${ch}2\nDebug.Print x`);
    const e = err0(r);
    assert.ok(e, `U+${ch.codePointAt(0).toString(16)} should stop`);
    assert.ok(e.message.includes("識別子に使えない文字があります"), e.message);
  }
});

test("XPLAT-04 VBA normal arithmetic and Japanese identifiers still work", async () => {
  assert.deepEqual(out0(await run("vba", "Dim x\nx = 1 + 2\nDebug.Print x")), ["3"]);
  assert.deepEqual(out0(await run("vba", "Dim 合計\n合計 = 3\nDebug.Print 合計")), ["3"]);
});

/* ---------------- XPLAT-05: PowerShell CRLF バッククォート行継続 ---------------- */

test("XPLAT-05 PowerShell backtick line continuation works with CRLF and CR", async () => {
  assert.deepEqual(out0(await run("powershell", "$x = 1 + `\r\n2\r\nWrite-Output $x")), ["3"]);
  assert.deepEqual(out0(await run("powershell", "$x = 1 + `\r2\rWrite-Output $x")), ["3"]);
  assert.deepEqual(out0(await run("powershell", "$x = 1 + `\n2\nWrite-Output $x")), ["3"]);
});

/* ---------------- XPLAT-06: 単独 CR・U+2028 のコメント飲み込み／行番号 ---------------- */

test("XPLAT-06 JS // comment ends at CR and at U+2028/U+2029", async () => {
  assert.deepEqual(out0(await run("javascript", "// comment\rlet x = 7;\rconsole.log(x);\r")), ["7"]);
  assert.deepEqual(out0(await run("javascript", "// comment console.log(7);")), ["7"]);
  assert.deepEqual(out0(await run("javascript", "// comment console.log(8);")), ["8"]);
});

test("XPLAT-06 C++ CR-separated lines keep line numbers and run", async () => {
  const r = await run("cpp", "#include <cstdio>\nint main() {\r\n  int a = 1;\r  int b = 2;\r  printf(\"%d\", a + b);\r}");
  assert.deepEqual(out0(r), ["3"]);
  const lines = (r.paths?.[0]?.trace || []).map((t) => t.line);
  assert.ok(lines.includes(3) && lines.includes(4), `trace lines: ${JSON.stringify(lines)}`);
});

test("XPLAT-06 C# // comment ends at CR", async () => {
  assert.deepEqual(out0(await run("csharp", "// comment\rConsole.WriteLine(7);\r")), ["7"]);
});

test("XPLAT-06 R # comment ends at CR", async () => {
  assert.deepEqual(out0(await run("r", "# comment\rx <- 7\nprint(x)")), ["7"]);
});

test("XPLAT-06 PowerShell CR statements and CR comment", async () => {
  assert.deepEqual(out0(await run("powershell", "$x = 1\r$y = $x + 2\rWrite-Output $y")), ["3"]);
  assert.deepEqual(out0(await run("powershell", "# comment\r$x = 9\rWrite-Output $x")), ["9"]);
});

test("XPLAT-06 ImageJ // comment ends at CR", async () => {
  assert.deepEqual(out0(await run("imagej", "// comment\rprint(7);")), ["7"]);
});

test("XPLAT-06 AutoHotkey CR-separated hotkey body runs", async () => {
  assert.deepEqual(out0(await run("autohotkey", "^!n::{\rx := 1\rMsgBox x\r}")), ["1"]);
  assert.deepEqual(out0(await run("autohotkey", "^!n::{\r\nx := 1\r\nMsgBox x\r\n}")), ["1"]);
});

test("XPLAT-06 UI.Vision JSON with CR line endings parses and runs", async () => {
  const r = await run("uivision", '{\r  "Name":"t",\r  "Commands":[{"Command":"echo","Target":"ok","Value":""}]\r}');
  assert.deepEqual(out0(r), ["ok"]);
});

/* ---------------- XPLAT-07: JSON の RFC 8259 外空白 ---------------- */

test("XPLAT-07 parseJsonLocated rejects non-RFC8259 whitespace in UI.Vision JSON", async () => {
  for (const ch of ["　", " ", "﻿", "\x0B", "\x0C", " ", " "]) {
    const code = `{\n  ${ch}"Name":"t","Commands":[{"Command":"echo","Target":"ok","Value":""}]\n}`;
    const r = await run("uivision", code);
    assert.ok(err0(r), `U+${ch.codePointAt(0).toString(16)} should be rejected`);
  }
  const ok = await run("uivision", '{\n  "Name":"t","Commands":[{"Command":"echo","Target":"ok","Value":""}]\n}');
  assert.deepEqual(out0(ok), ["ok"]);
});

/* ---------------- XPLAT-08: 資源境界の汎用エラー化／R 文字列ガード／WDL 深さ ---------------- */

test("XPLAT-08 JS flat 1500-term chain stops with the resource message, not the generic one", async () => {
  const chain = Array(1500).fill("1").join("+");
  const r = await run("javascript", `console.log(${chain});`);
  const e = err0(r);
  assert.ok(e, "should stop");
  assert.ok(e.message.includes("大きすぎて"), e.message);
  assert.ok(!e.message.includes("予期しない"), e.message);
});

test("XPLAT-08 PowerShell flat chain never degrades to the generic message", async () => {
  const chain = Array(1500).fill("1").join("+");
  const r = await run("powershell", `$x = ${chain}\nWrite-Output $x`);
  const e = err0(r);
  if (e) {
    assert.ok(!e.message.includes("予期しない"), e.message);
    assert.ok(e.message.includes("大きすぎて"), e.message);
  } else {
    assert.deepEqual(out0(r), ["1500"]);
  }
});

test("XPLAT-08 WDL deep nesting stops with the depth message; normal expression still works", async () => {
  const r = await run("powerautomatecloud", "@{" + "(".repeat(5000) + "1" + ")".repeat(5000) + "}");
  assert.ok(r.error && r.error.message.includes("式の入れ子が深すぎます"), JSON.stringify(r.error));
  assert.deepEqual(out0(await run("powerautomatecloud", "@{add(1, 2)}")), ["3"]);
});

test("XPLAT-08 ImageJ deep block nesting stops with the resource message", async () => {
  const r = await run("imagej", "if (1) { ".repeat(3000) + "x = 1;" + " }".repeat(3000));
  const e = err0(r);
  assert.ok(e && e.message.includes("大きすぎて"), JSON.stringify(e));
});

test("XPLAT-08 R strrep/sprintf/formatC are capped at the string length limit", async () => {
  for (const code of [
    's <- strrep("a", 100000000)\nprint(nchar(s))',
    's <- sprintf("%10000000s", "a")\nprint(nchar(s))',
    "s <- formatC(1, width = 10000000)\nprint(nchar(s))",
  ]) {
    const r = await run("r", code);
    const e = err0(r);
    assert.ok(e && e.message.includes("文字列長の上限です"), `${code} → ${JSON.stringify(e)}`);
  }
  assert.deepEqual(out0(await run("r", 'print(strrep("ab", 3))')), ['c("ababab")']);
});

/* ---------------- XPLAT-09: R の垂直タブ ---------------- */

test("XPLAT-09 R rejects VT as whitespace but still accepts FF (real R 4.3.3)", async () => {
  const bad = await run("r", "x <- 1 + \x0b 2\nprint(x)");
  assert.ok(err0(bad), "VT should be a syntax error in R");
  assert.deepEqual(out0(await run("r", "x <- 1 + \x0c 2\nprint(x)")), ["c(3)"]);
});

/* ---------------- XPLAT-10: EXTENDING.md のレベル表再生成手順 ---------------- */

test("XPLAT-10 EXTENDING.md documents build-ref-levels.mjs and the 17 types", () => {
  const doc = readFileSync(new URL("../docs/EXTENDING.md", import.meta.url), "utf8");
  assert.ok(doc.includes("node scripts/build-ref-levels.mjs"), "level regeneration step must be documented");
  assert.ok(doc.includes("対象17種類"), "type count must match the single-mode 17 types");
});
