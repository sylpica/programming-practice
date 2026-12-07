// バッチ54 MISC レーンの回帰テスト。
// 対象: XPLAT-R11-01（VBA 識別子のホワイトリスト化）、JS-R11-01
// （長さ・添字・上限位置の BigInt 暗黙変換）、SMALL-REST-R11-01
// （AHK HasMethod の Array／Map 判定）、BROWSER-R11-01
// （fullRefs 0件案内の複合フィルタ併記）。
// 期待値は実ランタイム（Node v24.22.1）・一次情報（[MS-VBAL]
// §3.3.5.1、ECMA-262、AutoHotkey v2 公式 HasMethod.htm／Array.htm／
// Map.htm）で固定した。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { definitions, advancedOnlyDefinitions, getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog, itemStatus, statusInfo } from "../js/core/catalog.js";
import { referenceLevel, countByLevel } from "../js/core/ref-levels.js";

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
  const model =
    id === "autohotkey"
      ? structuredClone({ ...def.model.defaults, event: null })
      : structuredClone(def.model.defaults);
  return def.simulate(code, model);
}
const out0 = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const err0 = (r) => r.error || r.paths?.[0]?.error || null;

/* ---------------- XPLAT-R11-01: VBA 識別子のホワイトリスト化 ---------------- */

// 監査プローブで幻の変数になった非文字記号（ダッシュ類・数学記号・
// 通貨／一般記号・句読類。報告書の列挙を全て含む）。
const PHANTOM_CHARS = [
  "‐", "‑", "‒", "–", "—", "―", // Pd
  "×", "÷", "±", "∕", "⁄", "∞", "≠", "≤", "≥", // Sm
  "€", "¥", "£", "©", "®", "™", "°", "‰", "→", // Sc／So
  "†", "§", "¶", "«", "・", // Po 等
];

test("fix54 XPLAT-R11-01: 非文字記号は被演算子位置で幻の変数にならず停止する", async () => {
  assert.equal(PHANTOM_CHARS.length, 29);
  for (const ch of PHANTOM_CHARS) {
    const r = await run("vba", `Dim x\nx = 1 + ${ch}2\nDebug.Print x`);
    const e = err0(r);
    assert.ok(e, `U+${ch.codePointAt(0).toString(16).toUpperCase()} は停止すべき`);
    assert.deepEqual(out0(r), [], `U+${ch.codePointAt(0).toString(16).toUpperCase()} で誤値を出さない`);
  }
});

test("fix54 XPLAT-R11-01: 非文字記号で始まる名前は変数として成立しない", async () => {
  for (const ch of ["—", "€", "・", "–"]) {
    const r = await run("vba", `Dim ${ch}x\n${ch}x = 3\nDebug.Print ${ch}x`);
    assert.ok(err0(r), `${ch} 始まりの識別子は停止すべき`);
  }
  // 空白なしの被演算子位置でも同様に停止する。
  const r = await run("vba", "Dim x\nx = 1+–2\nDebug.Print x");
  assert.ok(err0(r));
});

test("fix54 XPLAT-R11-01: XPLAT-04 是正済みの6文字は従来どおり名指しエラー", async () => {
  for (const ch of ["−", "­", "‎", "‏", " ", " "]) {
    const r = await run("vba", `Dim x\nx = 1 + ${ch}2\nDebug.Print x`);
    const e = err0(r);
    assert.ok(e, `U+${ch.codePointAt(0).toString(16)} should stop`);
    assert.ok(e.message.includes("識別子に使えない文字があります"), e.message);
  }
});

test("fix54 XPLAT-R11-01: 正当な識別子（日本語・ギリシャ文字・アクセント・長音）は受理される", async () => {
  assert.deepEqual(out0(await run("vba", "Dim 合計\n合計 = 3\nDebug.Print 合計")), ["3"]);
  assert.deepEqual(out0(await run("vba", "Dim α\nα = 3\nDebug.Print α")), ["3"]);
  assert.deepEqual(out0(await run("vba", "Dim café\ncafé = 4\nDebug.Print café")), ["4"]);
  // 結合文字（e + U+0301）の分解形アクセントも受理する。
  assert.deepEqual(out0(await run("vba", "Dim café\ncafé = 5\nDebug.Print café")), ["5"]);
  assert.deepEqual(out0(await run("vba", "Dim ユーザー名\nユーザー名 = 6\nDebug.Print ユーザー名")), ["6"]);
  assert.deepEqual(out0(await run("vba", "Dim my_var1\nmy_var1 = 7\nDebug.Print my_var1")), ["7"]);
  assert.deepEqual(out0(await run("vba", "Dim x\nx = 1 + 2\nDebug.Print x")), ["3"]);
});

/* ---------------- JS-R11-01: BigInt の暗黙数値変換 ---------------- */

const JS_BIGINT_CASES = [
  'console.log("a".padStart(3n, "0"))',
  'console.log("a".padEnd(3n, "0"))',
  'console.log("ab".repeat(2n))',
  "let a=[1,2,3]; a.splice(0n, 1n);",
  "let a=[1,2]; a.splice(0, 1n);",
  "console.log([1,[2]].flat(1n))",
  'console.log("aXbXc".split("X", 1n))',
  "console.log(new Uint8Array([1,2]).subarray(0n, 1n).length)",
  "console.log(new Uint8Array([1,2]).subarray(0, 1n).length)",
  "let t=new Uint8Array([1,2,3]); t.set([9], 0n);",
  "console.log(new ArrayBuffer(4).slice(0n).byteLength)",
  "console.log(new ArrayBuffer(4).slice(0, 1n).byteLength)",
  // 兄弟表面（同じ numArg 経路）: toSpliced／with／includes の添字位置、
  // ArrayBuffer コンストラクタの長さ位置。
  "console.log([1,2,3].toSpliced(0n, 1n))",
  "console.log([1,2,3].with(0n, 9))",
  "console.log([1,2,3].includes(1, 0n))",
  "console.log(new ArrayBuffer(4n).byteLength)",
];

test("fix54 JS-R11-01: 長さ・添字・上限位置の BigInt は全て TypeError で停止する", async () => {
  for (const code of JS_BIGINT_CASES) {
    const r = await run("javascript", code);
    const e = err0(r);
    assert.ok(e, code);
    assert.equal(e.category, "TypeError", code);
    assert.match(String(e.message ?? e), /BigInt/, code);
    assert.deepEqual(out0(r), [], code);
  }
});

test("fix54 JS-R11-01: 通常の数値引数と DataView の BigInt 値渡しは壊れない", async () => {
  assert.deepEqual(out0(await run("javascript", 'console.log("a".padStart(3, "0"))')), ["00a"]);
  assert.deepEqual(out0(await run("javascript", 'console.log("ab".repeat(2))')), ["abab"]);
  assert.deepEqual(out0(await run("javascript", "let a=[1,2,3]; a.splice(0, 1); console.log(a.length)")), ["2"]);
  assert.deepEqual(out0(await run("javascript", "console.log([1,[2]].flat(1).length)")), ["2"]);
  assert.deepEqual(out0(await run("javascript", 'console.log("aXbXc".split("X", 1).length)')), ["1"]);
  assert.deepEqual(out0(await run("javascript", "console.log(new Uint8Array([1,2]).subarray(0, 1).length)")), ["1"]);
  assert.deepEqual(out0(await run("javascript", "console.log(new ArrayBuffer(4).slice(0).byteLength)")), ["4"]);
  // setBigInt64 の第2引数は BigInt そのものが値であり、変換対象ではない。
  assert.deepEqual(
    out0(await run("javascript", "let dv=new DataView(new ArrayBuffer(8)); dv.setBigInt64(0, 5n); console.log(dv.getBigInt64(0))")),
    ["5n"],
  );
  assert.deepEqual(
    out0(await run("javascript", "let dv=new DataView(new ArrayBuffer(8)); dv.setUint8(0, 7); console.log(dv.getUint8(0))")),
    ["7"],
  );
});

/* ---------------- SMALL-REST-R11-01: AHK HasMethod ---------------- */

const valOf = async (code, name = "x") => {
  const r = await run("autohotkey", code);
  assert.equal(err0(r), null, JSON.stringify(err0(r)));
  return r.paths[0].vars[name];
};

test("fix54 SMALL-REST-R11-01: Array／Map は呼び出し可能でも Call 持ちでもない", async () => {
  assert.equal(await valOf("x := HasMethod([1])"), 0);
  assert.equal(await valOf('x := HasMethod([1], "Call")'), 0);
  assert.equal(await valOf("x := HasMethod(Map())"), 0);
  assert.equal(await valOf('x := HasMethod(Map(), "Call")'), 0);
  assert.equal(await valOf("x := HasMethod({})"), 0);
  assert.equal(await valOf('x := HasProp([1], "Call")'), 0);
  assert.equal(await valOf('x := HasProp(Map(), "Call")'), 0);
});

test("fix54 SMALL-REST-R11-01: SR-07 是正の本体（ParamCount 判定）は壊れない", async () => {
  assert.equal(await valOf('x := HasMethod([1], "Push")'), 1);
  assert.equal(await valOf('x := HasMethod([1], "Pop", 0)'), 1);
  assert.equal(await valOf('x := HasMethod([1], "Pop", 1)'), 0);
  assert.equal(await valOf('x := HasMethod([1], "Push", 1)'), 1);
  // Push は公式に可変長（1個以上）のため 2 でも 1 が正しい。
  assert.equal(await valOf('x := HasMethod([1], "Push", 2)'), 1);
  assert.equal(await valOf('x := HasMethod([1], "Nope")'), 0);
  assert.equal(await valOf('x := HasMethod(Map(), "Set", 2)'), 1);
  // クラス構築の呼び出し形そのものは従来どおり動作する。
  assert.equal(await valOf("a := Array(10, 20)\nx := a.Length"), 2);
  assert.equal(await valOf('m := Map("a", 1)\nx := m.Count'), 1);
});

/* ---------------- BROWSER-R11-01: fullRefs の 0 件案内 ---------------- */

const appSource = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

function extractFunctions(source, names) {
  const chunks = [];
  for (const name of names) {
    const start = source.indexOf("function " + name + "(");
    assert.ok(start >= 0, name + " not found in js/app.js");
    let depth = 0,
      state = "code";
    let j = source.indexOf("{", start);
    for (; j < source.length; j++) {
      const c = source[j],
        next = source[j + 1];
      if (state === "code") {
        if (c === "'") state = "single";
        else if (c === '"') state = "double";
        else if (c === "`") state = "template";
        else if (c === "/" && next === "/") {
          state = "line";
          j++;
        } else if (c === "/" && next === "*") {
          state = "block";
          j++;
        } else if (c === "{") depth++;
        else if (c === "}") {
          depth--;
          if (depth === 0) {
            j++;
            break;
          }
        }
      } else if (state === "single") {
        if (c === "\\") j++;
        else if (c === "'") state = "code";
      } else if (state === "double") {
        if (c === "\\") j++;
        else if (c === '"') state = "code";
      } else if (state === "template") {
        if (c === "\\") j++;
        else if (c === "`") state = "code";
      } else if (state === "line") {
        if (c === "\n") state = "code";
      } else if (state === "block") {
        if (c === "*" && next === "/") {
          state = "code";
          j++;
        }
      }
    }
    chunks.push(source.slice(start, j));
  }
  return chunks.join("\n");
}

class FakeEl {
  constructor(tag, text) {
    this.tagName = String(tag || "div").toUpperCase();
    this.textContent = text ?? "";
    this.childNodes = [];
    this.value = "";
    this.classList = { add() {} };
  }
  append(...nodes) {
    for (const n of nodes) if (n) this.childNodes.push(n);
  }
  replaceChildren(...nodes) {
    this.childNodes = [];
    this.append(...nodes);
  }
  get childElementCount() {
    return this.childNodes.length;
  }
  setAttribute() {}
}

function buildFullRefs({ activeDef, reference }) {
  const els = {
    referenceSearch: new FakeEl("input"),
    fullSearch: new FakeEl("input"),
    refStatusFilter: new FakeEl("select"),
    refLevelFilter: new FakeEl("select"),
    refList: new FakeEl("div"),
    fullReferences: new FakeEl("div"),
  };
  els.refStatusFilter.value = "all";
  els.refLevelFilter.value = "1";
  const $ = (id) => els[id];
  const el = (tag, text) => new FakeEl(tag, text);
  const factory = new Function(
    "$",
    "el",
    "reference",
    "active",
    "itemStatus",
    "statusInfo",
    "referenceLevel",
    "countByLevel",
    extractFunctions(appSource, [
      "statusWithFallback",
      "referenceOnlyMark",
      "applyReferenceOnlyMark",
      "refSearchText",
      "refLevelMatches",
      "renderRefs",
      "fullRefs",
    ]) + "\nreturn { fullRefs };",
  );
  const fns = factory($, el, reference, activeDef, itemStatus, statusInfo, referenceLevel, countByLevel);
  return { els, ...fns };
}

async function mergedReference(id) {
  const def = getDefinition(id);
  const merged = mergeCatalog(def, await loadAdvanced(def));
  return { def, reference: merged.reference };
}

test("fix54 BROWSER-R11-01: 状態＋レベル＋検索の複合では両方の理由と対処を併記する", async () => {
  const { def, reference } = await mergedReference("python");
  const item = reference.find((r) => r.name === "json.loads");
  assert.ok(item, "前提: json.loads がカタログにある");
  assert.equal(referenceLevel(def.id, item), 2, "前提: json.loads はレベル2");
  assert.notEqual(itemStatus(item), "unverified", "前提: json.loads は未検証ではない");
  const { els, fullRefs } = buildFullRefs({ activeDef: def, reference });
  els.refLevelFilter.value = "1";
  els.refStatusFilter.value = "unverified";
  els.fullSearch.value = "json.loads";
  fullRefs();
  assert.equal(els.fullReferences.childElementCount, 1);
  const msg = els.fullReferences.childNodes[0].textContent;
  assert.match(msg, /状態とレベルの両方で除外されています/);
  assert.match(msg, /状態の絞り込みを変更し/);
  assert.match(msg, /全レベル.*1 件表示されます/);
});

test("fix54 BROWSER-R11-01: 単独フィルタ時の既存の正確な案内は壊れない", async () => {
  // レベル単独（PAクラウド L1=0件種別）: 件数つきレベル案内。
  const pa = await mergedReference("powerautomatecloud");
  {
    const { els, fullRefs } = buildFullRefs({ activeDef: pa.def, reference: pa.reference });
    els.refLevelFilter.value = "1";
    els.refStatusFilter.value = "all";
    els.fullSearch.value = "";
    fullRefs();
    const msg = els.fullReferences.childNodes[0].textContent;
    assert.match(msg, /選択中のレベルには該当する項目がありません/);
    assert.match(msg, /全レベル.*137 件/);
  }
  // レベル単独（Python L1＋json.loads）: 「全レベルで 1 件」。
  const py = await mergedReference("python");
  {
    const { els, fullRefs } = buildFullRefs({ activeDef: py.def, reference: py.reference });
    els.refLevelFilter.value = "1";
    els.refStatusFilter.value = "all";
    els.fullSearch.value = "json.loads";
    fullRefs();
    const msg = els.fullReferences.childNodes[0].textContent;
    assert.match(msg, /選択中のレベルには該当する項目がありません/);
    assert.match(msg, /全レベル.*1 件表示されます/);
  }
  // 状態単独（全レベル＋未検証＋json.loads）: 状態案内。
  {
    const { els, fullRefs } = buildFullRefs({ activeDef: py.def, reference: py.reference });
    els.refLevelFilter.value = "all";
    els.refStatusFilter.value = "unverified";
    els.fullSearch.value = "json.loads";
    fullRefs();
    const msg = els.fullReferences.childNodes[0].textContent;
    assert.match(msg, /選択中の状態には該当する項目がありません/);
    assert.match(msg, /状態の絞り込みを変更してください/);
  }
});

test("fix54 BROWSER-R11-01: 検索語が残る派生ケースで「全項目が表示されます」と言わない", async () => {
  const { def, reference } = await mergedReference("powerautomatecloud");
  const { els, fullRefs } = buildFullRefs({ activeDef: def, reference });
  els.refLevelFilter.value = "1"; // この種類にはレベル1の項目がない
  els.refStatusFilter.value = "all";
  els.fullSearch.value = "zzz"; // 検索ヒットなし語
  fullRefs();
  assert.equal(els.fullReferences.childElementCount, 1);
  const msg = els.fullReferences.childNodes[0].textContent;
  assert.match(msg, /レベル1の項目がありません/);
  assert.match(msg, /検索条件に一致する項目もありません/);
  assert.match(msg, /検索条件を変更しない限り/);
  assert.doesNotMatch(msg, /全項目が表示されます/);
});
