// バッチ105 Bクラスタ：ABLIND-JS-ADV-MAP-SET の固定確認。
// 実 Node 24 では new なしの Map()／Set() 等は
// TypeError: Constructor X requires 'new' になる（オラクル突合済み）。
// エンジンは new 付き形で構築し、関数呼び出し形は TypeError で止める。
import test from "node:test";
import assert from "node:assert/strict";
import { definitions } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const def = definitions.find((d) => d.id === "javascript");
const adv = await loadAdvanced(def);
const merged = mergeCatalog(
  { reference: def.reference || [], templates: def.templates || [], glossary: def.glossary || [] },
  adv,
);
async function run(code) {
  const r = await def.simulate(code, structuredClone(def.model.defaults));
  const p = (r.paths || [])[0];
  return {
    error: r.error ? r.error.message : p && p.error ? p.error.message : null,
    category: r.error ? r.error.category : p && p.error ? p.error.category : null,
    outputs: p ? p.outputs.map((o) => o.text) : [],
  };
}

test("ABLIND-JS-ADV-MAP-SET: テンプレート js-adv-map-set は new 付きで実 Node と同じ値を出す", async () => {
  const t = merged.templates.find((x) => x.id === "js-adv-map-set");
  assert.ok(t, "テンプレートが存在する");
  assert.match(t.code, /new Map\(\)/);
  assert.match(t.code, /new Set\(/);
  assert.doesNotMatch(t.intro, /newを付けず/);
  const r = await run(t.code);
  assert.equal(r.error, null);
  // ab lind が記録した実績値（300／false／2／2／true／3）と一致する。
  assert.deepEqual(r.outputs, ["300", "false", "2", "2", "true", "3"]);
});

test("ABLIND-JS-ADV-MAP-SET: new なしコンストラクタ呼び出しは全種 TypeError（実 Node 突合）", async () => {
  const plain = [
    "Map()", "Map([['a', 1]])", "Set([1, 2])", "WeakMap()", "WeakSet()",
    "ArrayBuffer(8)", "DataView(new ArrayBuffer(8))",
    "Int8Array([1])", "Uint8Array([1])", "Uint8ClampedArray([1])",
    "Int16Array([1])", "Uint16Array([1])", "Int32Array([1])",
    "Uint32Array([1])", "Float32Array([1])", "Float64Array([1])",
    "Float16Array([1])", "BigInt64Array([1n])", "BigUint64Array([1n])",
  ];
  for (const expr of plain) {
    const r = await run("const v = " + expr + ";");
    assert.match(r.error ?? "", /Constructor \w+ requires 'new'/, expr);
    assert.equal(r.category, "TypeError", expr);
  }
});

test("ABLIND-JS-ADV-MAP-SET: new 付き形は全種で構築できる（括弧なし形を含む）", async () => {
  const checks = [
    ["const m = new Map([['a', 1]]); console.log(m.get('a'));", ["1"]],
    ["const s = new Set([1, 1, 2]); console.log(s.size);", ["2"]],
    ["const w = new WeakMap(); const k = {}; w.set(k, 5); console.log(w.get(k));", ["5"]],
    ["const w = new WeakSet(); const k = {}; w.add(k); console.log(w.has(k));", ["true"]],
    ["const b = new ArrayBuffer(8); console.log(b.byteLength);", ["8"]],
    ["const v = new DataView(new ArrayBuffer(8)); console.log(v.byteLength);", ["8"]],
    ["const a = new Uint8Array([1, 2, 3]); console.log(a.length, a[2]);", ["3 3"]],
    ["const a = new Float64Array([1.5]); console.log(a[0]);", ["1.5"]],
    ["const a = new BigInt64Array([3n]); console.log(a[0]);", ["3n"]],
    ["const m = new Map; m.set('x', 9); console.log(m.get('x'));", ["9"]],
  ];
  for (const [code, expected] of checks) {
    const r = await run(code);
    assert.equal(r.error, null, code);
    assert.deepEqual(r.outputs, expected, code);
  }
});

test("ABLIND-JS-ADV-MAP-SET: 隣接形（関数呼び出しが合法なコンストラクタ）は壊れない", async () => {
  // Date() は実 JavaScript でも関数呼び出しが合法（現在時刻の文字列）。
  let r = await run("console.log(typeof Date());");
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["string"]);
  // Array／Number／String／Boolean／Object／Symbol／Error／RegExp は関数呼び出し可。
  r = await run("console.log(Array(3).length, Number('5'), String(7), Boolean(1), typeof Symbol('x'), Error('e').message, RegExp('a').source);");
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["3 5 7 true symbol e a"]);
  // new Date は従来どおりパーサが名指し停止する（確定契約 R31-N5 系）。
  r = await run("const d = new Date(0);");
  assert.match(r.error ?? "", /new 演算子/);
  // 同名ローカル変数がある場合の new は実 JavaScript どおり束縛が優先する。
  r = await run("const Map = 5; const m = new Map();");
  assert.match(r.error ?? "", /コンストラクタではありません/);
});
