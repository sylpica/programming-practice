// B55-XPARSE（修正バッチ55・パーサ／Cファミリ系レーン）
// XPARSE-R12-01／R12-03 への是正の回帰テスト。
// 正は実 Roslyn csc 8.0.428（参照アセンブリ付き）／実 g++ 13.3：
// - checked／unchecked／unsafe／stackalloc 等の真の予約語は、宣言の
//   あらゆる位置（foreach 反復変数・ラムダ引数・out 変数・クラス名・
//   ジェネリック型／StringBuilder 宣言）でコンパイルエラーになる。
//   文脈キーワード（record 等）は全位置で合法。
// - C++ の範囲 for 反復変数・コンテナ宣言の変数名も予約語はエラー。
// - ブロックコメントは空白と等価であり、キーワードに密着した形
//   （using/*c*/System; 等）でもディレクティブ行は成立する。
import test from "node:test";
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
    const em = loaded.engineModule;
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

async function run(id, code) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  return d.simulate(code, model);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));

const ok = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, `${id}: ${code}`);
};
const ng = async (id, code, msgPart) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
};

// ---- XPARSE-R12-01：C# foreach 反復変数 ----
test("R12-01: foreach 反復変数の予約語は拒否（var 形・型付き形）", async () => {
  for (const w of ["checked", "unchecked", "unsafe", "class", "int", "namespace", "string", "void", "this", "stackalloc"])
    await ng("csharp", `int[] a = {7}; foreach (var ${w} in a) { Console.WriteLine(1); }`, `予約語「${w}」は変数名として使えません`);
  await ng("csharp", `int[] a = {7}; foreach (int checked in a) { Console.WriteLine(1); }`, "予約語「checked」は変数名として使えません");
});
test("R12-01: foreach 反復変数の文脈キーワードは受理", async () => {
  await ok("csharp", `int[] a = {7}; foreach (var record in a) { Console.WriteLine(record); }`, ["7"]);
  await ok("csharp", `int[] a = {7}; foreach (var value in a) { Console.WriteLine(value); }`, ["7"]);
});

// ---- XPARSE-R12-01：C# ラムダ引数 ----
test("R12-01: ラムダ引数の予約語は拒否（括弧形・型付き・単一形）", async () => {
  await ng("csharp", `int[] a = {7}; System.Array.ForEach(a, (checked) => Console.WriteLine(checked));`, "予約語「checked」は変数名として使えません");
  await ng("csharp", `int[] a = {7}; System.Array.ForEach(a, (int unchecked) => Console.WriteLine(unchecked));`, "予約語「unchecked」は変数名として使えません");
  await ng("csharp", `int[] a = {7}; System.Array.ForEach(a, unsafe => Console.WriteLine(unsafe));`, "予約語「unsafe」は変数名として使えません");
});
test("R12-01: ラムダ引数の文脈キーワードは受理", async () => {
  await ok("csharp", `int[] a = {7}; System.Array.ForEach(a, (record) => Console.WriteLine(record));`, ["7"]);
});

// ---- XPARSE-R12-01：C# out 変数宣言 ----
test("R12-01: out 変数宣言の予約語は拒否（var 形・型付き形）", async () => {
  await ng("csharp", `bool b = int.TryParse("5", out var checked); Console.WriteLine(checked);`, "予約語「checked」は変数名として使えません");
  await ng("csharp", `bool b = int.TryParse("5", out int unsafe); Console.WriteLine(unsafe);`, "予約語「unsafe」は変数名として使えません");
  await ng("csharp", `bool b = int.TryParse("5", out int class); Console.WriteLine(1);`, "予約語「class」は変数名として使えません");
});
test("R12-01: out 変数宣言の文脈キーワードは受理", async () => {
  await ok("csharp", `bool b = int.TryParse("5", out var record); Console.WriteLine(record);`, ["5"]);
});

// ---- XPARSE-R12-01：C# クラス名 ----
test("R12-01: クラス名の予約語は拒否", async () => {
  for (const w of ["checked", "class", "int", "void", "namespace", "string", "if"])
    await ng("csharp", `class ${w} { public int x; } Console.WriteLine(1);`, `予約語「${w}」はクラス名として使えません`);
});
test("R12-01: クラス名の文脈キーワードは受理", async () => {
  await ok("csharp", `class record { public int x; } Console.WriteLine(1);`, ["1"]);
});

// ---- XPARSE-R12-01：C# ジェネリック型／StringBuilder 宣言（兄弟表面） ----
test("R12-01: ジェネリック型・StringBuilder 宣言の予約語は拒否", async () => {
  await ng("csharp", `using System.Collections.Generic;\nList<int> checked = new List<int>(); Console.WriteLine(1);`, "予約語「checked」は変数名として使えません");
  await ng("csharp", `using System.Text;\nStringBuilder class = new StringBuilder(); Console.WriteLine(1);`, "予約語「class」は変数名として使えません");
});

// ---- XPARSE-R12-01：C++ 範囲 for・コンテナ宣言 ----
test("R12-01: C++ 範囲 for 反復変数の予約語は拒否", async () => {
  await ng("cpp", `#include <cstdio>\nint main(){ int a[1] = {7}; for (int class : a) { printf("%d", class); } return 0; }`, "予約語「class」は変数名として使えません");
  await ng("cpp", `#include <cstdio>\n#include <vector>\nint main(){ std::vector<int> v = {1}; for (auto new : v) { printf("%d", new); } return 0; }`, "予約語「new」は変数名として使えません");
  await ng("cpp", `#include <cstdio>\n#include <vector>\nint main(){ std::vector<int> v = {1}; for (int template : v) { printf("%d", template); } return 0; }`, "予約語「template」は変数名として使えません");
});
test("R12-01: C++ コンテナ宣言の予約語は拒否・通常名は受理", async () => {
  await ng("cpp", `#include <cstdio>\n#include <vector>\nint main(){ std::vector<int> class = {1}; printf("1"); return 0; }`, "予約語「class」は変数名として使えません");
  await ok("cpp", `#include <cstdio>\nint main(){ int a[1] = {7}; for (int v : a) { printf("%d", v); } return 0; }`, ["7"]);
});

// ---- XPARSE-R12-03：ディレクティブ行の密着ブロックコメント ----
test("R12-03: キーワード密着ブロックコメントのディレクティブ行は受理", async () => {
  await ok("csharp", `using/*c*/System;\nConsole.WriteLine(1);`, ["1"]);
  await ok("csharp", `namespace/*c*/Foo;\nConsole.WriteLine(1);`, ["1"]);
  await ok("cpp", `#include <cstdio>\nusing/*c*/namespace std;\nint main(){ printf("1\\n"); return 0; }`, ["1\n"]);
});
test("R12-03: 空白を伴う形・C の #include 密着形は従来どおり受理", async () => {
  await ok("csharp", `using /*c*/ System;\nConsole.WriteLine(1);`, ["1"]);
  await ok("c", `#include/*c*/<stdio.h>\nint main(){ printf("1\\n"); return 0; }`, ["1\n"]);
});
