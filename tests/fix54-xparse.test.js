// B54-CFAM（修正バッチ54・CFAM レーン）
// XPARSE-R11-01／R11-02 への是正の回帰テスト。
// 正は実 Roslyn csc 8.0.428（参照アセンブリ付き、本レーンで再実測）：
// - ブロックコメント＋using／namespace は構文解析を通過する
//   （コメントで始まるファイル＋using は通常形）。
// - using が実文の後ろにある形は csc でも CS1529 になるため、
//   アプリが using 文として残す（受理しない）のは実物どおり。
// - checked／unchecked／unsafe／stackalloc は真の予約語で、
//   4語×4位置（ローカル変数／フィールド／引数名／メソッド名）が
//   全てコンパイルエラー（CS1001／CS1519／CS1585 等）。@付き形と
//   他の文脈キーワード（get／var／async／record 等）は合法。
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

// ------------------------------------------------- R11-01 コメント後の using／namespace
test("XPARSE-R11-01 ブロックコメントより後ろの using／namespace が虚偽拒否されない", async () => {
  await ok("csharp", "/* x */\nusing System;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "/* x */ using System;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "using System;\n/* x */\nusing System.Text;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "/* multi\nline */\nusing System;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "/* multi\nline */ using System;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "\n/* x */\n\nusing System;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "/* x */\nnamespace Foo;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "/* x */ namespace Foo;\nConsole.WriteLine(1);", ["1"]);
  // 同行の後置ブロックコメントも正規形として扱う
  await ok("csharp", "using System; /* trailing */\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "namespace Foo; /* trailing */\nConsole.WriteLine(1);", ["1"]);
  // 対照（従来どおり）：コメントなし・行コメント版
  await ok("csharp", "using System;\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "// hi\nusing System;\nConsole.WriteLine(1);", ["1"]);
});

test("XPARSE-R11-01 XP-06 の固定を壊さない（コメント内指令・不正 using・C/C++ include）", async () => {
  // コメントの中身はディレクティブでも using でもない
  await ok("cpp", "/* #include <x> */\nint main(){ return 0; }");
  await ok("csharp", "/* #define X */\nConsole.WriteLine(1);", ["1"]);
  await ok("csharp", "/* using System; */\nConsole.WriteLine(1);", ["1"]);
  // 文字列リテラルの中身はコメントではない（#define は従来どおり名指し）
  await ng("csharp", 'string s = "/*";\n#define X\nConsole.WriteLine(1);', "#define");
  await ok("csharp", 'string s = "/* not comment */";\nConsole.WriteLine(s);', ["/* not comment */"]);
  // 不正な using は無言で消えず、using 文として残る
  await ng("csharp", "using 123;\nConsole.WriteLine(1);", "using 文");
  // 実文の後ろの using は実 csc でも CS1529（受理しないのが実物どおり）
  await ng("csharp", "int x = 1;\nusing System;\nConsole.WriteLine(x);", "using 文");
  await ng("csharp", 'string s = "/* not comment */";\nusing System;\nConsole.WriteLine(1);', "using 文");
  // 未閉じコメントは従来どおり名指し
  await ng("csharp", "/* unclosed\nusing System;\nConsole.WriteLine(1);", "コメントが閉じられていません");
  // C／C++ の #include はコメント後でも従来どおり正常
  await ok("c", "/* x */\n#include <stdio.h>\nint main(){ printf(\"1\"); return 0; }", ["1"]);
  await ok("cpp", "/* x */\n#include <iostream>\nint main(){ return 0; }");
  // 複数行コメントが終わる行で using／include を除去しても、コメントの
  // 対応（*/）が壊れて「コメントが閉じられていません」にならない
  await ok("csharp", "/* multi\nline */ using System;\nConsole.WriteLine(1);", ["1"]);
  await ok("c", "/* multi\nline */ #include <stdio.h>\nint main(){ printf(\"1\"); return 0; }", ["1"]);
  await ok("cpp", "/* multi\nline */ using namespace std;\nint main(){ return 0; }");
});

// ------------------------------------------------- R11-02 予約名の再裁定
test("XPARSE-R11-02 checked／unchecked／unsafe／stackalloc は宣言名にできない（実 csc 再裁定）", async () => {
  for (const w of ["checked", "unchecked", "unsafe", "stackalloc"]) {
    await ng("csharp", `int ${w} = 1; Console.WriteLine(${w});`, `予約語「${w}」は変数名として使えません`);
    await ng("csharp", `class C { public int ${w}; }`, `予約語「${w}」はフィールド名として使えません`);
  }
  // stackalloc の誤帰属（「stackalloc 式」）ではなく宣言名エラーになる
  const r = await run("csharp", "int stackalloc = 4; Console.WriteLine(stackalloc);");
  assert.ok(errOf(r), "受理されてしまった");
  assert.ok(!(errOf(r).message || "").includes("stackalloc 式"), `誤帰属のまま: ${errOf(r).message}`);
  // 真の stackalloc 式は従来どおり式として名指される
  await ng("csharp", "int[] a = stackalloc int[3];", "stackalloc 式");
});

test("XPARSE-R11-02 文脈キーワードの受理と checked／unsafe 構文は維持する", async () => {
  // 他の文脈キーワードは宣言名として合法（実 csc とも整合）
  await ok("csharp", "int get = 1; Console.WriteLine(get);", ["1"]);
  await ok("csharp", "int var = 2; Console.WriteLine(var);", ["2"]);
  await ok("csharp", "int async = 3; Console.WriteLine(async);", ["3"]);
  await ok("csharp", "int record = 4; Console.WriteLine(record);", ["4"]);
  await ok("csharp", "class C { public int get; }");
  // checked／unchecked 構文そのものは従来どおり動く
  await ok("csharp", "int n = 1;\nchecked { n = n + 1; }\nConsole.WriteLine(n);", ["2"]);
  await ok("csharp", "int n = 2147483647;\nunchecked { n = n + 1; }\nConsole.WriteLine(n);", ["-2147483648"]);
  // unsafe 文は従来どおり名指しで停止する
  await ng("csharp", "unsafe { int x = 1; }", "unsafe 文");
  // JS の yield／await 除外（統合 §3.2 の正しい部分）は触らない
  await ok("javascript", "let yield = 1; console.log(yield);", ["1"]);
  await ok("javascript", "let await = 1; console.log(await);", ["1"]);
});
