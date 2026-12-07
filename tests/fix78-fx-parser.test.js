// 修正バッチ78・XFUNC-FX レーン（fix78-fx-parser）回帰テスト
// 対象（集中ラウンド F3、証跡 work/focus-f3-evidence/XFUNC-FX.md §2、
// 統合報告書 MUSE-CONV-R32-FOCUS-F3 §2-27〜30 が正本）:
// - XF3-01（P2）: 文レベル simple() の代入照合（assignOps）が生値のみで
//   種別ガードが無く、内容が "="／"+="／"<-" 等の文字列リテラルが代入
//   演算子として消費され、副作用つきで具体値が捏造されていた
//   （JS／R／C／C++／C# の全方言で再現。C系には文レベルの投機ブロック
//   （c-family.js の複合代入の受け皿）という別経路もあった）。
// - XF3-02（P3）: C／C++ のカンマ演算子ループ（commaCtx）が文字列 ","
//   をカンマ演算子と誤認し、(1 "," 2) が本物のカンマ式と同値に受理
//   されていた。
// - XF3-03（P2）: take(":") の生値照合（種別ガード欠如）で、オブジェ
//   クト／レコードリテラルのキー区切りと三項演算子の区切り ":" が
//   文字列リテラルで代替でき、具体値が捏造されていた（JS／FX）。
// - XF3-04（P3）: R 呼出引数の名前付き照合（ts[i+1].v === "=" の生値
//   照合＋ take("=")）で c(a "=" 1) が受理され、本物の名前付き形
//   c(a = 1) と完全一致していた（値は不変で名前のみ捏造）。
// 是正: 照合箇所に peek()／atStmtEnd() と同種の種別ガード
//   （k === "string" のトークンはデータであり構造記号・演算子ではない）
//   を一般化した。対象は script.js の take(v) 本体・文レベル代入照合・
//   R 名前付き引数の先読みと、c-family.js のカンマ演算子ループ・複合
//   代入の受け皿。本物の記号・演算子トークンは k が "string" ではない
//   ため、本物の代入・コロン・名前付き引数の受理形は全方言で不変。
// オラクル: 実 Node（SyntaxError、本バッチで実測）、実 gcc
//   （expected ';'／')' before string constant、本バッチで実測）、
//   実 Roslyn csc 8.0.428（CS1002／CS1026、本バッチで実測）、
//   実 R 4.3.3（unexpected string constant、本バッチで実測）、
//   Power Fx は Microsoft Learn の並置裁定＋アプリ自身の具体値挙動。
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

const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const runWith = async (id, code, model) => {
  const d = await ready(id);
  return d.simulate(code, model || structuredClone(d.model.defaults), {
    operations: 100000000,
    milliseconds: 120000,
  });
};
const varsOf = (r) => (r.paths || []).map((p) => p.vars);

/* ================= XF3-01 文レベル代入の文字列誤認 ================= */

test("XF3-01 JS: a \"=\" 2／a \"+=\" 2 は停止し値を捏造しない", async () => {
  for (const code of [
    'let a = 1; a "=" 2;',
    'let a = 1; a "+=" 2;',
    'let a = 5; a "-=" 2;',
    'let a = [1, 2]; a[0] "=" 5;',
    'let o = { x: 1 }; o.x "=" 5;',
  ]) {
    const r = await runWith("javascript", code);
    assert.ok(errOf(r), code);
    assert.deepEqual(varsOf(r), [], code);
  }
});

test("XF3-01 R: x \"<-\" 2／x \"=\" 2 は停止する", async () => {
  for (const code of ['x "<-" 2', 'x "=" 2']) {
    const r = await runWith("r", code);
    assert.ok(errOf(r), code);
    assert.deepEqual(varsOf(r), [], code);
  }
});

test("XF3-01 C／C++／C#: 文レベルの文字列代入演算子は停止する", async () => {
  for (const id of ["c", "cpp"]) {
    for (const code of ['int a = 1; a "=" 2;', 'int a = 1; a "+=" 2;', 'int a = 1; a "%=" 2;']) {
      const r = await runWith(id, code);
      assert.ok(errOf(r), `${id}: ${code}`);
      assert.deepEqual(varsOf(r), [], `${id}: ${code}`);
    }
  }
  const cs = await runWith("csharp", 'int a = 1; a "=" 2;');
  assert.ok(errOf(cs));
  assert.deepEqual(varsOf(cs), []);
});

test("XF3-01 対照: 本物の代入・複合代入は全方言で不変", async () => {
  const js = await runWith("javascript", "let a = 1; a = 2; a += 3;");
  assert.equal(errOf(js), null);
  assert.equal(varsOf(js)[0].a, 5);
  const r = await runWith("r", "x <- 2\ny = 3");
  assert.equal(errOf(r), null);
  assert.equal(varsOf(r)[0].x, 2);
  assert.equal(varsOf(r)[0].y, 3);
  for (const id of ["c", "cpp", "csharp"]) {
    const rr = await runWith(id, "int a = 1; a = 2; a += 3;");
    assert.equal(errOf(rr), null, id);
    assert.equal(varsOf(rr)[0].a, 5, id);
  }
  // c-family の複合代入の受け皿（RG-348）経由の本物形も不変
  const mod = await runWith("c", "int a = 5; a %= 2;");
  assert.equal(errOf(mod), null);
  assert.equal(varsOf(mod)[0].a, 1);
  const shl = await runWith("cpp", "int a = 5; a <<= 1;");
  assert.equal(errOf(shl), null);
  assert.equal(varsOf(shl)[0].a, 10);
});

/* ================= XF3-02 C系カンマ演算子の文字列誤認 ================= */

test("XF3-02 C／C++: (1 \",\" 2) は停止し、文レベルの a \",\" 2 も停止する", async () => {
  for (const id of ["c", "cpp"]) {
    const bad = await runWith(id, 'int b = (1 "," 2);');
    assert.ok(errOf(bad), id);
    assert.deepEqual(varsOf(bad), [], id);
    const stmt = await runWith(id, 'int a = 1; a "," 2;');
    assert.ok(errOf(stmt), `${id} stmt`);
  }
});

test("XF3-02 対照: 本物のカンマ式 (1, 2) は不変", async () => {
  for (const id of ["c", "cpp"]) {
    const ok = await runWith(id, "int b = (1, 2);");
    assert.equal(errOf(ok), null, id);
    assert.equal(varsOf(ok)[0].b, 2, id);
  }
});

/* ================= XF3-03 take(\":\") の文字列誤認 ================= */

test("XF3-03 JS: {x \":\" 1} は停止し具体値を捏造しない", async () => {
  for (const code of [
    'let o = {x ":" 1};',
    'let o = {x ":" 1, y ":" 2};',
    'let o = {a: {b ":" 2}};',
    'let arr = [{x ":" 1}];',
  ]) {
    const r = await runWith("javascript", code);
    assert.ok(errOf(r), code);
    assert.deepEqual(varsOf(r), [], code);
  }
});

test("XF3-03 JS: 三項の区切り \":\" の文字列代替は停止する", async () => {
  const r = await runWith("javascript", 'let b = true ? 1 ":" 2;');
  assert.ok(errOf(r));
  assert.deepEqual(varsOf(r), []);
});

test("XF3-03 対照: 本物のコロン形（オブジェクト・三項・Python 辞書）は不変", async () => {
  const obj = await runWith("javascript", "let o = {x: 1, y: 2};");
  assert.equal(errOf(obj), null);
  assert.deepEqual(varsOf(obj)[0].o, { x: 1, y: 2 });
  const cond = await runWith("javascript", "let b = true ? 1 : 2;");
  assert.equal(errOf(cond), null);
  assert.equal(varsOf(cond)[0].b, 1);
  const py = await runWith("python", 'd = {"a": 1}\nb = d["a"]');
  assert.equal(errOf(py), null);
  // Python 方言の vars は表示文字列で保持される（土台 HEAD と同一の表現）
  assert.equal(varsOf(py)[0].b, "1");
});

/* ================= XF3-04 R 名前付き引数の文字列誤認 ================= */

test("XF3-04 R: c(a \"=\" 1) は停止し名前を捏造しない", async () => {
  const r = await runWith("r", 'y <- c(a "=" 1)\nz <- names(y)');
  assert.ok(errOf(r));
  assert.deepEqual(varsOf(r), []);
});

test("XF3-04 対照: 本物の名前付き形 c(a = 1) は不変", async () => {
  const r = await runWith("r", "y <- c(a = 1)\nz <- names(y)");
  assert.equal(errOf(r), null);
  // 名前付きベクトルは配列＋ names プロパティで表現される
  assert.equal(varsOf(r)[0].y[0], 1);
  assert.deepEqual(varsOf(r)[0].y.names, ["a"]);
  assert.deepEqual(varsOf(r)[0].z, ["a"]);
  const plain = await runWith("r", "y <- c(1)");
  assert.equal(errOf(plain), null);
  assert.deepEqual(varsOf(plain)[0].y, [1]);
});

/* ================= Power Fx（XF3-03 のレコード表面） ================= */

const paDef = await ready("powerapps");
const paModel = () => {
  const m = structuredClone(paDef.model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};
const paRun = (code) => paDef.simulate(code, paModel(), { operations: 100000000, milliseconds: 120000 });
const paErrs = (r) => [r.error?.message, ...(r.paths || []).map((p) => p.error?.message)].filter(Boolean);

test("XF3-03 FX: {x \":\" 1} のレコードは停止し値を捏造しない", async () => {
  for (const code of ['Set(y, {x ":" 1}.x)', 'Set(y, First([{x ":" 1}]).x)']) {
    const r = await paRun(code);
    assert.ok(paErrs(r).length > 0, code);
    assert.ok(!(r.paths || []).some((p) => p.vars?.y !== undefined), code);
  }
});

test("XF3-03 FX 対照: 本物のレコード形は不変", async () => {
  const r = await paRun("Set(y, {x: 1}.x)");
  assert.deepEqual(paErrs(r), []);
  assert.deepEqual((r.paths || []).map((p) => p.vars?.y), [1]);
  const t = await paRun("Set(y, First([{x: 1}]).x)");
  assert.deepEqual(paErrs(t), []);
  assert.deepEqual((t.paths || []).map((p) => p.vars?.y), [1]);
});

/* ================= 隣接対照（共有パーサ変更の影響確認） ================= */

test("隣接対照: AHK の並置連結モデル（内容非依存）は不変", async () => {
  const d = await ready("autohotkey");
  const model = () => structuredClone({ ...d.model.defaults, event: null });
  const c1 = await runWith("autohotkey", 'x := 1 "x"', model());
  assert.equal(errOf(c1), null);
  assert.equal(varsOf(c1)[0].x, "1x");
  const c2 = await runWith("autohotkey", 'x := "a" . "b"', model());
  assert.equal(errOf(c2), null);
  assert.equal(varsOf(c2)[0].x, "ab");
});

test("隣接対照: 文字列リテラルの通常使用（値そのもの）は不変", async () => {
  const js = await runWith("javascript", 'let s = ":"; let t = "="; let u = ",";');
  assert.equal(errOf(js), null);
  assert.equal(varsOf(js)[0].s, ":");
  assert.equal(varsOf(js)[0].t, "=");
  assert.equal(varsOf(js)[0].u, ",");
});
