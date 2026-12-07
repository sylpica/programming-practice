// 修正バッチ56・CORE レーン（共有基盤層）回帰テスト。
// 対象:
// - XPATH-R13-01／CFAM-CS-R13-01（P1）: valueIdentity の文字列同一性が
//   65文字以上で先頭32＋末尾32へ切り捨てられ、中間だけ異なる文字列が
//   同一視されて同時成立パスが欠落していた。是正は長さ＋全文の二重
//   ハッシュ（RG-890 の C# 配列要約と同水準）。
// - CFAM-CS-R13-02（P3）: オブジェクト同一性（WeakMap の参照 ID）が
//   パス分岐時の状態複製（structuredClone）で作り直され、同一変数の
//   再評価でも相関が失われていた。是正は内容同一性（複製を跨いで保持
//   され、変更されれば変わる）。
// - XPARSE-R13-05（P3）: JS 配列分割代入の束縛葉で予約語のエラー帰属が
//   「class 式」に化けていた。正しい帰属（予約語は変数名に使えない／
//   代入先が不正）を固定する。
// - VBA-R13-01（P3）: ID_EXCLUDED の \u3008-\u303F が杭州数字
//   U+3021–U+3029（[MS-VBAL] §3.3.5.1.3 で有効）を含み、継続位置で
//   虚偽停止していた。RG-892 と同じ範囲分割除外で是正し、変更は
//   この9コードポイントだけに限られることを固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definitions, advancedOnlyDefinitions, getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

for (const def of [...definitions, ...advancedOnlyDefinitions]) {
  const loaded = await loadAdvanced(def);
  const merged = mergeCatalog(
    { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
    loaded,
  );
  def.__catalogReference = merged.reference;
  if (loaded?.engineModule?.applyAdvancedEngine) {
    const hooked = loaded.engineModule.applyAdvancedEngine(def, merged);
    if (hooked && hooked !== def) {
      if (typeof hooked.scan === "function") def.scan = hooked.scan;
      if (typeof hooked.simulate === "function") def.simulate = hooked.simulate;
    }
  }
}
const LIFT = { operations: 100000000, milliseconds: 120000 };
const paModel = () => {
  const m = structuredClone(getDefinition("powerapps").model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};
const runPA = (code) => getDefinition("powerapps").simulate(code, paModel(), LIFT);
const paVars = (r, k) => (r.paths || []).map((p) => p.vars?.[k]).sort();
const runCS = (code) =>
  getDefinition("csharp").simulate(code, structuredClone(getDefinition("csharp").model.defaults));
const csErr = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const csOuts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text)).sort();
const csPathSet = async (code) => {
  const r = await runCS(code);
  assert.equal(csErr(r), null, `${code.slice(0, 60)} => ${csErr(r)?.message}`);
  return csOuts(r);
};
const dJS = getDefinition("javascript");
const runJS = (code) => dJS.simulate(code, structuredClone(dJS.model.defaults));
const jsErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const vba = getDefinition("vba");
const runVBA = (code) => vba.simulate(code, structuredClone(vba.model.defaults));

const A81 = "a".repeat(40) + "X" + "b".repeat(40);
const B81 = "a".repeat(40) + "Y" + "b".repeat(40);

/* ---------- R13-01：長文字列の同一性（切り捨ての根絶） ---------- */

test("R13-01 PA: 中間だけ異なる81文字文字列の条件対は独立 [0,1,2,3]", async () => {
  const r = await runPA(
    `Set(x, 0); If(Concatenate(In1.Text, "${A81}") = "z", Set(x, x + 1)); If(Concatenate(In1.Text, "${B81}") = "z", Set(x, x + 2))`,
  );
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(paVars(r, "x"), [0, 1, 2, 3]);
});

test("R13-01 PA: 同一の長文字列の繰り返しは相関 [0,3] を維持", async () => {
  const r = await runPA(
    `Set(x, 0); If(Concatenate(In1.Text, "${A81}") = "z", Set(x, x + 1)); If(Concatenate(In1.Text, "${A81}") = "z", Set(x, x + 2))`,
  );
  assert.equal(r.error, undefined, r.error?.message);
  assert.deepEqual(paVars(r, "x"), [0, 3]);
});

test("R13-01 C#: IndexOf の長文字列引数違いは独立・同一は相関", async () => {
  const code = (second) =>
    `string s = Console.ReadLine(); int z = 0; if (s.IndexOf("${A81}") >= 0) z += 1; if (s.IndexOf("${second}") >= 0) z += 2; Console.WriteLine(z);`;
  assert.deepEqual(await csPathSet(code(B81)), ["0", "1", "2", "3"]);
  assert.deepEqual(await csPathSet(code(A81)), ["0", "3"]);
});

test("R13-01 C#: Replace の長文字列引数違いも独立", async () => {
  const code =
    `string s = Console.ReadLine(); int z = 0; if (s.Replace("${A81}", "x").Length > 0) z += 1; if (s.Replace("${B81}", "x").Length > 0) z += 2; Console.WriteLine(z);`;
  assert.deepEqual(await csPathSet(code), ["0", "1", "2", "3"]);
});

/* ---------- CFAM-CS-R13-02：オブジェクト同一性は複製を跨ぐ ---------- */

test("R13-02 C#: ジャグ配列変数を未確定レシーバへ2回渡すと相関 [0,3]", async () => {
  const code =
    `string s = Console.ReadLine(); string[][] j = new string[2][]; j[0] = new string[]{"a"}; j[1] = new string[]{"b"}; ` +
    `int z = 0; if (s.Foo(j) > 0) z += 1; if (s.Foo(j) > 0) z += 2; Console.WriteLine(z);`;
  assert.deepEqual(await csPathSet(code), ["0", "3"]);
});

test("R13-02 C#: 同一 StringBuilder 変数の2回渡しも相関 [0,3]", async () => {
  const code =
    `string s = Console.ReadLine(); StringBuilder sb = new StringBuilder("x"); ` +
    `int z = 0; if (s.Foo(sb) > 0) z += 1; if (s.Foo(sb) > 0) z += 2; Console.WriteLine(z);`;
  assert.deepEqual(await csPathSet(code), ["0", "3"]);
});

test("R13-02 C#: 呼び出し間で内容が変われば別状態として独立 [0,1,2,3]", async () => {
  const code =
    `string s = Console.ReadLine(); string[][] j = new string[2][]; j[0] = new string[]{"a"}; j[1] = new string[]{"b"}; ` +
    `int z = 0; if (s.Foo(j) > 0) z += 1; j[0] = new string[]{"c"}; if (s.Foo(j) > 0) z += 2; Console.WriteLine(z);`;
  assert.deepEqual(await csPathSet(code), ["0", "1", "2", "3"]);
});

test("R13-02 C#: RG-890 の平坦配列（同一内容＝相関／差分＝独立）は不変", async () => {
  const code = (second) =>
    `string s = Console.ReadLine(); string[] a = new string[]{"a", "b"}; string[] b = new string[]{${second}}; ` +
    `int z = 0; if (s.Foo(a) > 0) z += 1; if (s.Foo(b) > 0) z += 2; Console.WriteLine(z);`;
  assert.deepEqual(await csPathSet(code(`"a", "b"`)), ["0", "3"]);
  assert.deepEqual(await csPathSet(code(`"a", "c"`)), ["0", "1", "2", "3"]);
});

/* ---------- XPARSE-R13-05：分割代入の束縛葉の帰属 ---------- */

test("R13-05 JS: 配列パターンの予約語葉は「予約語は変数名に使えません」に帰属", async () => {
  for (const code of [
    "const [class, y] = [1, 2];",
    "const [a, class] = [1, 2];",
    "const [a, ...class] = [1, 2];",
    "const {a: class} = {a: 1};",
    "for (const [class, y] of [[1, 2]]) { }",
  ]) {
    const r = await runJS(code);
    const e = jsErr(r);
    assert.ok(e, code);
    assert.equal(e.message, "予約語は変数名に使えません：class", code);
    assert.equal(e.category, "SyntaxError", code);
  }
});

test("R13-05 JS: 代入形の予約語葉は代入先不正に帰属し、通常の分割代入は不変", async () => {
  const r = await runJS("[class, y] = [1, 2];");
  assert.equal(jsErr(r)?.message, "代入先が不正です：class には代入できません（Invalid left-hand side in assignment）");
  const ok = await runJS("const t = {v: 0}; [t.v] = [9]; console.log(t.v);");
  assert.equal(jsErr(ok), null);
  assert.deepEqual(ok.paths[0].outputs.map((o) => o.text), ["9"]);
});

/* ---------- VBA-R13-01：杭州数字の受理と範囲の限定 ---------- */

test("R13-01 VBA: 杭州数字 U+3021–U+3029 を継続位置に持つ識別子が受理される", async () => {
  for (let cp = 0x3021; cp <= 0x3029; cp++) {
    const ch = String.fromCodePoint(cp);
    const r = await runVBA(`Sub Main()\nDim a${ch}\na${ch} = 5\nDebug.Print a${ch}\nEnd Sub`);
    assert.equal(r.error, undefined, `U+${cp.toString(16)}: ${r.error?.message}`);
    assert.deepEqual(r.paths[0].outputs.map((o) => o.text), ["5"], `U+${cp.toString(16)}`);
  }
});

test("R13-01 VBA: 除外の維持（U+3031・U+3001）と RG-892 の受理は不変", async () => {
  for (const ch of ["〱", "、"]) {
    const r = await runVBA(`Sub Main()\nDim a${ch}\nEnd Sub`);
    const msg = r.error?.message ?? r.paths?.[0]?.error?.message ?? "";
    assert.ok(msg.includes("識別子に使えない文字があります"), `${ch}: ${msg}`);
  }
  const ok = await runVBA("Sub Main()\nDim 人々\n人々 = 7\nDebug.Print 人々\nEnd Sub");
  assert.equal(ok.error, undefined, ok.error?.message);
  assert.deepEqual(ok.paths[0].outputs.map((o) => o.text), ["7"]);
});
