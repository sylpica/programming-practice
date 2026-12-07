// 修正バッチ77・FX-PARSER レーン（fix77-fx-parser）回帰テスト
// 対象（集中ラウンド F2、証跡 work/focus-f2-evidence/G-05.md §1
// G05-F2-01、統合報告書 MUSE-CONV-R32-FOCUS-F2 §2 が正本）:
// - G05-F2-01（P2）: 共有パーサ（js/core/script.js）の式レベルの後置
//   演算子検査（メンバー `.`／添字 `[`／呼出 `(` の継続判定）に種別
//   ガードが無く、内容が演算子文字列と一致する文字列リテラル
//   （"["／"." 等）が添字・メンバー演算子として無言受理され、
//   構文的に無効な並置から具体値が捏造されていた（JS／R／C#／FX の
//   4方言で実測）。バッチ76（RG-1128）の atStmtEnd 一般化は文レベル
//   のみで、式レベルは未到達だった。
// 是正: expr() の後置ループ（改行継続判定・代入演算子照合を含む）と、
//   C系専用ループ（js/core/c-family.js の後置・二項ループおよび
//   ジェネリック呼出直後の後置チェーン）に、primary() の "<eof>"
//   ガード／peek()／atStmtEnd() と同種の種別ガード（k === "string" の
//   トークンはデータであり演算子ではない）を一般化した。本物の
//   演算子トークンは k が "string" ではないため、通常のメンバー
//   アクセス・添字・呼出・二項演算は不変。文レベルの是正到達
//   （並置形の停止）と文字列リテラルの通常使用も不変。
// オラクル: 実 Node（SyntaxError）、実 R 4.3.3（unexpected string
//   constant）、実 csc（CS1003 等の構文エラー）、Power Fx は
//   Microsoft Learn の裁定（区切りなしの並置は構文エラー）＋
//   アプリ自身の具体値挙動。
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

const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const runWith = async (id, code, model) => {
  const d = await ready(id);
  return d.simulate(code, model || structuredClone(d.model.defaults), {
    operations: 100000000,
    milliseconds: 120000,
  });
};
const varsOf = (r) => (r.paths || []).map((p) => p.vars);

/* ================= parseExpression 層（全方言） ================= */

const PE_DIALECTS = ["fx", "python", "csharp", "js", "c", "cpp", "r", "ahk"];

test("G05-F2-01 PE: 全方言で文字列の後置演算子並置が停止する", () => {
  for (const d of PE_DIALECTS) {
    for (const expr of ['a "[" 0 "]"', 'a "." b', 'a "(" 1 ")"', 'a "+" b']) {
      assert.throws(() => parseExpression(expr, d), undefined, `${d}: ${expr}`);
    }
  }
});

test("G05-F2-01 PE 対照: 全方言で通常の添字・呼出・二項は不変", () => {
  for (const d of PE_DIALECTS) {
    assert.equal(parseExpression("a[0]", d).k, "index", d);
    assert.equal(parseExpression("f(1)", d).k, "call", d);
    assert.equal(parseExpression("a + b", d).k, "binary", d);
  }
  for (const d of ["fx", "python", "csharp", "js", "c", "cpp", "ahk"]) {
    assert.equal(parseExpression("a.b", d).k, "member", d);
  }
});

/* ================= JavaScript フルプログラム ================= */

test("G05-F2-01 JS: a \"[\" 0 \"]\" は停止し値を捏造しない", async () => {
  const r = await runWith("javascript", 'let a = [1, 2]; let b = a "[" 0 "]";');
  assert.ok(errOf(r), "並置は構文エラー相当で停止しなければならない");
  assert.deepEqual(varsOf(r), []);
});

test("G05-F2-01 JS: s \".\" length／o \".\" x は停止する", async () => {
  for (const code of [
    'let s = "abc"; let n = s "." length;',
    "let o = { x: 1 }; let b = o \".\" x;",
    'let a = [1, 2, 3]; let b = a "." slice(1);',
  ]) {
    const r = await runWith("javascript", code);
    assert.ok(errOf(r), code);
    assert.deepEqual(varsOf(r), [], code);
  }
});

test("G05-F2-01 JS: a \"(\" … の呼出並置と 1 \"+\" 2 は停止する", async () => {
  for (const code of ['let a = [1, 2]; let b = a "(" 0 ")";', 'let b = 1 "+" 2;']) {
    const r = await runWith("javascript", code);
    assert.ok(errOf(r), code);
  }
});

test("G05-F2-01 JS 対照: 通常の添字・メンバー・呼出・改行継続は不変", async () => {
  const idx = await runWith("javascript", "let a = [1, 2]; let b = a[0];");
  assert.equal(errOf(idx), null);
  assert.equal(varsOf(idx)[0].b, 1);
  const mem = await runWith("javascript", 'let s = "abc"; let n = s.length;');
  assert.equal(errOf(mem), null);
  assert.equal(varsOf(mem)[0].n, 3);
  const call = await runWith("javascript", "let a = [1, 2, 3]; let b = a.slice(1);");
  assert.equal(errOf(call), null);
  assert.deepEqual(varsOf(call)[0].b, [2, 3]);
  const nlIdx = await runWith("javascript", "let a = [10, 20];\nlet b = a\n[0];");
  assert.equal(errOf(nlIdx), null);
  assert.equal(varsOf(nlIdx)[0].b, 10);
  const nlMem = await runWith("javascript", "let s = 'abc';\nlet n = s\n.length;");
  assert.equal(errOf(nlMem), null);
  assert.equal(varsOf(nlMem)[0].n, 3);
  const lit = await runWith("javascript", 'let y = "<eof>";');
  assert.equal(errOf(lit), null);
  assert.equal(varsOf(lit)[0].y, "<eof>");
});

/* ================= R フルプログラム ================= */

test("G05-F2-01 R: x \"[\" 1 \"]\"／x \"$\" a は停止する", async () => {
  for (const code of ['x <- c(1, 2)\ny <- x "[" 1 "]"', 'x <- list(a = 1)\ny <- x "$" a']) {
    const r = await runWith("r", code);
    assert.ok(errOf(r), code);
    assert.deepEqual(varsOf(r), [], code);
  }
});

test("G05-F2-01 R 対照: 通常の添字・$ は不変", async () => {
  const idx = await runWith("r", "x <- c(1, 2)\ny <- x[1]");
  assert.equal(errOf(idx), null);
  assert.deepEqual(varsOf(idx)[0].y, [1]);
  const mem = await runWith("r", "x <- list(a = 1)\ny <- x$a");
  assert.equal(errOf(mem), null);
  assert.equal(varsOf(mem)[0].y, 1);
});

/* ================= C#／C／C++ フルプログラム ================= */

test("G05-F2-01 C#: a \"[\" …／s \".\" Length／1 \"+\" 2 は停止する", async () => {
  for (const code of [
    'int[] a = { 1, 2 }; int b = a "[" 0 "]";',
    'string s = "abc"; int n = s "." Length;',
    'int b = 1 "+" 2;',
  ]) {
    const r = await runWith("csharp", code);
    assert.ok(errOf(r), code);
    assert.deepEqual(varsOf(r), [], code);
  }
});

test("G05-F2-01 C# 対照: 通常の添字・メンバー・二項は不変", async () => {
  const idx = await runWith("csharp", "int[] a = { 1, 2 }; int b = a[0];");
  assert.equal(errOf(idx), null);
  assert.equal(varsOf(idx)[0].b, 1);
  const mem = await runWith("csharp", 'string s = "abc"; int n = s.Length;');
  assert.equal(errOf(mem), null);
  assert.equal(varsOf(mem)[0].n, 3);
  const bin = await runWith("csharp", "int b = 1 + 2;");
  assert.equal(errOf(bin), null);
  assert.equal(varsOf(bin)[0].b, 3);
});

test("G05-F2-01 C# ジェネリック呼出直後: Cast<int>() \".\"／\"[\" は停止し通常形は不変", async () => {
  const pre = "List<int> inner = new List<int>(); inner.Add(1); inner.Add(2); ";
  for (const code of [
    pre + 'Console.WriteLine(inner.Cast<int>() "." Count());',
    pre + 'Console.WriteLine(inner.Cast<int>() "[" 0 "]");',
  ]) {
    const r = await runWith("csharp", code);
    assert.ok(errOf(r), code);
  }
  const ok = await runWith("csharp", pre + "Console.WriteLine(inner.Cast<int>().Count());");
  assert.equal(errOf(ok), null);
  assert.deepEqual(
    (ok.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text)),
    ["2"],
  );
});

test("G05-F2-01 C／C++: a \"[\" …／1 \"+\" 2 は停止し通常の添字は不変", async () => {
  for (const id of ["c", "cpp"]) {
    const bad = await runWith(id, 'int a[2] = { 1, 2 }; int b = a "[" 0 "]";');
    assert.ok(errOf(bad), id);
    const badBin = await runWith(id, 'int b = 1 "+" 2;');
    assert.ok(errOf(badBin), id);
    const ok = await runWith(id, "int a[2] = { 1, 2 }; int b = a[0];");
    assert.equal(errOf(ok), null, id);
    assert.equal(varsOf(ok)[0].b, 1, id);
  }
});

/* ================= Power Fx ================= */

const paDef = await ready("powerapps");
const paModel = () => {
  const m = structuredClone(paDef.model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};
const paRun = (code) => paDef.simulate(code, paModel(), { operations: 100000000, milliseconds: 120000 });
const paErrs = (r) => [r.error?.message, ...(r.paths || []).map((p) => p.error?.message)].filter(Boolean);

test("G05-F2-01 FX: \"a\" \".\" Length はメンバーアクセスでなく構文停止になる", async () => {
  const r = await paRun('Set(y, "a" "." Length)');
  const errs = paErrs(r);
  assert.ok(errs.length > 0, "並置は停止しなければならない");
  assert.ok(!errs.some((m) => m.includes("プロパティがありません")), JSON.stringify(errs));
  assert.ok(!(r.paths || []).some((p) => p.vars?.y !== undefined));
});

test("G05-F2-01 FX: [1,2] \"[\" 1 \"]\" の添字並置は停止する", async () => {
  const r = await paRun('Set(y, [1, 2] "[" 1 "]")');
  assert.ok(paErrs(r).length > 0);
  assert.ok(!(r.paths || []).some((p) => p.vars?.y !== undefined));
});

test("G05-F2-01 FX 対照: 通常のメンバー・関数・文字列リテラルは不変", async () => {
  const len = await paRun('Set(y, Len("abc"))');
  assert.deepEqual(paErrs(len), []);
  assert.deepEqual((len.paths || []).map((p) => p.vars?.y), [3]);
  const first = await paRun("Set(y, First([10, 20]).Value)");
  assert.deepEqual(paErrs(first), []);
  assert.deepEqual((first.paths || []).map((p) => p.vars?.y), [10]);
  const lit = await paRun('Set(y, "<eof>")');
  assert.deepEqual(paErrs(lit), []);
  assert.deepEqual((lit.paths || []).map((p) => p.vars?.y), ["<eof>"]);
  const cat = await paRun('Set(y, "a" & "b")');
  assert.deepEqual(paErrs(cat), []);
  assert.deepEqual((cat.paths || []).map((p) => p.vars?.y), ["ab"]);
});

test("G05-F2-01 FX 回帰: 文レベルの並置停止（バッチ76）は不変", async () => {
  const r = await paRun('Set(y, 1) "<eof>"');
  assert.ok(paErrs(r).length > 0);
  assert.ok(!(r.paths || []).some((p) => p.vars?.y !== undefined));
});

/* ================= Python／AHK（共有パーサ影響範囲の確認） ================= */

test("G05-F2-01 Python: 並置は従来どおり停止し通常の添字は不変", async () => {
  const bad = await runWith("python", 'a = [1, 2]\nb = a "[" 0 "]"');
  assert.ok(errOf(bad));
  const ok = await runWith("python", "a = [1, 2]\nb = a[0]");
  assert.equal(errOf(ok), null);
});

test("G05-F2-01 AHK 対照: 並置連結モデル（内容非依存）は不変", async () => {
  const d = await ready("autohotkey");
  const model = () => structuredClone({ ...d.model.defaults, event: null });
  const c1 = await runWith("autohotkey", 'x := 1 "x"', model());
  assert.equal(errOf(c1), null);
  assert.equal(varsOf(c1)[0].x, "1x");
  const c2 = await runWith("autohotkey", 'x := 1 "["', model());
  assert.equal(errOf(c2), null);
  assert.equal(varsOf(c2)[0].x, "1[");
  const c3 = await runWith("autohotkey", 'x := "a" . "b"', model());
  assert.equal(errOf(c3), null);
  assert.equal(varsOf(c3)[0].x, "ab");
});
