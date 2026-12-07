// B53-XPARSE（収束判定ラウンド第10試行・横断レーン修正バッチ53）
// CONV-R10-XPARSE の新規欠陥18家族（XP-R10-01〜18）への是正の回帰テスト。
// 正は各言語の実ランタイム（Node v24／CPython 3.12.3／gcc・g++ 13.3／
// R 4.3.3／dotnet csc 8.0.428）と公式仕様（ECMA-262／RFC 8259／
// PowerShell 言語仕様／MS-VBAL 等）で実測・照合した。
// 保持項目（テスト対象外）：XP-R10-15 項目5（WDL 中置演算子。製品が
// 独自文法として明示し既存テストが固定しているため統合側の裁定待ち）、
// UC-XPARSE-1（ImageJ 実ランタイム無し）、UC-XPARSE-2（cmd.exe 実機
// 無し）、UC-XPARSE-3（AHK／Power Fx の Zs 空白の厳密仕様が一次資料
// のみで確定しない）。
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
  if (id === "autohotkey") model.event = null;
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
const pyOk = (code, expected) => ok("python", code, expected);
const pyErr = (code, msgPart) => ng("python", code, msgPart);

// ------------------------------------------------- XP-01 CR／U+2028／U+2029 の行境界
test("XP-R10-01 CR単独・U+2028 が行境界になり、コメントが後続を飲まない", async () => {
  await ok("javascript", "// c\rconsole.log(1);", ["1"]);
  await ok("javascript", "let a = 1\rlet b = 2\rconsole.log(a + b)", ["3"]);
  await ok("javascript", "let a = 1\u2028let b = 2\u2028console.log(a + b)", ["3"]);
  await ok("powershell", "# c\rWrite-Output 1", ["1"]);
  await ok("powershell", "$a = 1\r$b = 2\rWrite-Output ($a + $b)", ["3"]);
  await ok("autohotkey", "a := 1\rb := 2\rMsgBox(a + b)", ["3"]);
  await ok("imagej", "// c\rprint(1);", ["1"]);
  const r = await run("javascript", "let a = 1\rlet b = 2\rlet c = ;");
  assert.equal(errOf(r)?.line, 3, "CR でも行番号が進む");
  await ng("vba", "Sub Main()\nDim s\ns = \"abc\rDebug.Print \" & \"hi\"\nDebug.Print s\nEnd Sub");
});

// ------------------------------------------------- XP-02 共有パーサの方言リーク
test("XP-R10-02 他方言の構文・演算子がリークしない", async () => {
  await ng("javascript", "if true { console.log(1); }");
  await ng("c", "int main() { if 1 { return 0; } return 0; }");
  await ng("r", "x <- 1\nx += 2\nprint(x)");
  await ng("r", "print(1 === 1)");
  await ng("r", "print(1 <> 2)");
  await ng("r", "print(TRUE and FALSE)");
  await ng("r", "for (1 in 1:3) print(1)");
  await ng("r", "print(c(1, 2,))");
  await ng("powerapps", "Notify(1 == 1)");
  await ng("powerapps", "Set(x, 1); x += 2; Notify(x)");
  await ng("powerapps", "Set(x, 1); x++; Notify(x)");
  await ng("autohotkey", "MsgBox(1 <> 2)");
});

// ------------------------------------------------- XP-03 予約語の宣言名
test("XP-R10-03 予約語を宣言名・省略プロパティ名にできない", async () => {
  await ng("javascript", "let true = 1;");
  await ng("javascript", "console.log({true});");
  await ok("javascript", "console.log({true: 1}.true);", ["1"]);
  await ng("c", "int main() { int if = 1; return 0; }");
  await ng("vba", "Sub Main()\nDim If As Integer\nEnd Sub");
});

// ------------------------------------------------- XP-04 ループ外 break／continue はパース時
test("XP-R10-04 到達しない分岐内のループ外 break／continue も SyntaxError", async () => {
  await ng("javascript", "if (false) { break; }");
  await ng("javascript", "console.log(1); break;");
  await ng("c", "int main() { if (0) { continue; } return 0; }");
});

// ------------------------------------------------- XP-05 JS のカンマ・区切り・残余
test("XP-R10-05 JS の位置依存カンマ演算子・数値区切り・残余末尾カンマ", async () => {
  await ok("javascript", "let a = (1, 2); console.log(a);", ["2"]);
  await ok("javascript", "console.log(0x1_0n);", ["16n"]);
  await ok("javascript", "console.log(.1_2);", ["0.12"]);
  await ng("javascript", "let [a, ...b,] = [1, 2];");
  await ng("javascript", "console.log(1_0e+);");
});

// ------------------------------------------------- XP-06 c-family 前処理
test("XP-R10-06 BOM・コメント内指令・C# 補間の前処理是正", async () => {
  await ng("c", "\uFEFF\uFEFFint main(){ return 0; }", "U+FEFF");
  await ok("cpp", "/* #include <x> */\nint main(){ return 0; }");
  await ng("csharp", "Console.WriteLine($\"{1\");");
});

// ------------------------------------------------- XP-07 JSON の空白は RFC 8259 の4文字だけ
test("XP-R10-07 parseJsonLocated の非標準空白・不可視文字", async () => {
  await ng("powerautomate", "[{\"type\": \"SetVariable\", \"name\": \"x\", \"value\":\u30001}]", "U+3000");
  await ng("powerautomate", "\uFEFF[{\"type\": \"SetVariable\", \"name\": \"x\", \"value\": 1}]", "U+FEFF");
});

// ------------------------------------------------- XP-08 Python f文字列
test("XP-R10-08 f文字列の残余・タプル・単独 }・隣接連結・式内コメント", async () => {
  await pyErr("print(f\"{1 2}\")");
  await pyOk("print(f\"{1, 2}\")", ["(1, 2)"]);
  await pyErr("print(f\"}\")");
  await pyOk("print('a{1}' f\"{2}\")", ["a{1}2"]);
  await pyOk("print(f\"{1 # comment\n}\")", ["1"]);
});

// ------------------------------------------------- XP-09 Python 文字列・bytes 字句
test("XP-R10-09 bytes エスケープ・隣接連結・三連引用符・raw 継続", async () => {
  await pyOk("b = b\"\\u0041\"\nprint(len(b))", ["6"]);
  await pyOk("b = b\"\\777\"\nprint(b[0])", ["255"]);
  await pyOk("print(b\"a\" b\"b\")", ["b'ab'"]);
  await pyErr("print(b\"a\" \"b\")");
  await pyOk("s = \"\"\"a\\\"\"\"b\"\"\"\nprint(s)", ["a\"\"\"b"]);
  await pyErr("s = r\"\"\"a\\\"\"\"");
  await pyOk("s = r\"a\\\nb\"\nprint(repr(s))", ["'a\\\\\\nb'"]);
});

// ------------------------------------------------- XP-10 Python try／def／デコレータ検証
test("XP-R10-10 except・def・デコレータの構文検証", async () => {
  await pyErr("try:\n pass\nexcept:\n pass\nexcept ValueError:\n pass");
  await pyErr("try:\n raise ValueError\nexcept ValueError, TypeError:\n pass");
  await pyErr("try:\n raise ValueError\nexcept ValueError:\n pass\nexcept* TypeError:\n pass");
  await pyErr("try:\n raise ValueError\nexcept ValueError as 5:\n pass");
  await pyErr("def f(*): return 1");
  await pyErr("def f(*, **kw): return 1");
  await pyOk("def f(*, a): return a\nprint(f(a=3))", ["3"]);
  await pyErr("def f(*a=1): return a");
  await pyErr("def f(__debug__): return 1");
  await pyErr("@deco\nx = 1");
});

// ------------------------------------------------- XP-11 Python 式・文・スコープ
test("XP-R10-11 for タプル・基底展開・BOM・全角 in・辞書 **・walrus・末尾バックスラッシュ・nonlocal", async () => {
  await pyOk("for x in 1, 2:\n    print(x)", ["1", "2"]);
  await pyOk("class B:\n    pass\nclass C(*[B]):\n    pass\nprint('ok')", ["ok"]);
  await pyOk("\uFEFFprint(1)", ["1"]);
  await pyErr("print(1 \uFF49\uFF4E [1])");
  await pyErr("a = {1: 2}\nprint({**a or a})");
  await pyErr("print([x := 1 for x in [1, 2]])");
  await pyErr("x = 1\\");
  await pyErr("if False:\n    a, b += 1, 2");
  await pyErr("if False:\n    del (a, *b)");
  await pyOk("def f():\n    x = 1\n    class C:\n        nonlocal x\n        x = 2\n    return x\nprint(f())", ["2"]);
  // with () は実 CPython では実行時 TypeError であり SyntaxError では
  // ない（監査の主張は構文エラーの虚偽帰属まで。非 CM 値への with の
  // 実行時扱いは with 5: と同じエンジン一般のモデルで本レーン対象外）。
  const r = await run("python", "with ():\n    pass");
  assert.ok(!(errOf(r)?.message || "").startsWith("SyntaxError"), `with () が SyntaxError になった: ${errOf(r)?.message}`);
});

// ------------------------------------------------- XP-12 PowerShell CRLF・FEFF
test("XP-R10-12 PowerShell の CRLF 行継続と文中 FEFF", async () => {
  await ok("powershell", "$x = 1 + `\r\n2\r\nWrite-Output $x", ["3"]);
  await ng("powershell", "\uFEFF\uFEFFWrite-Output 1", "U+FEFF");
  await ng("powershell", "$a\uFEFFb = 1\nWrite-Output $a", "U+FEFF");
  await ok("powershell", "\uFEFF$x = 1\nWrite-Output $x", ["1"]);
});

// ------------------------------------------------- XP-13 cmd の ^ と set /a
test("XP-R10-13 cmd 引用符内の ^ はリテラル、不正16進は名指し", async () => {
  await ok("cmd", "echo \"a^\"");
  await ng("cmd", "set /a x=0x", "0x");
});

// ------------------------------------------------- XP-14 擬似言語のエラー経路・深さ・未閉じコメント
test("XP-R10-14 擬似言語のエラーメッセージ消失・深さ上限・未閉じ /*", async () => {
  const r = await run("pseudo", "x ← 1 +");
  assert.ok(errOf(r), "受理されてしまった");
  assert.ok(!(errOf(r).message || "").includes("undefined"), `message が undefined: ${errOf(r).message}`);
  await ng("pseudo", "/* unclosed\nx ← 1");
  await ng("pseudo", "x ← " + "(".repeat(120) + "1" + ")".repeat(120));
});

// ------------------------------------------------- XP-15 WDL 複数行呼出・行番号・深さ・数値
test("XP-R10-15 WDL の複数行呼出・先頭空行の行番号・不正数値", async () => {
  await ok("powerautomatecloud", "add(1,\n2)");
  await ng("powerautomatecloud", "\n\n@add(1,)", null);
  const r = await run("powerautomatecloud", "\n\n@add(1,)");
  assert.equal(errOf(r)?.line, 3, "先頭空行でも行番号がずれない");
  await ng("powerautomatecloud", "add(1e, 2)", "1e");
});

// ------------------------------------------------- XP-16 VBA 数値・行継続・ソフトハイフン
test("XP-R10-16 VBA の不正数値・行継続規則・ソフトハイフン", async () => {
  await ng("vba", "Sub Main()\nDim x\nx = &H1G\nEnd Sub", "&H1G");
  await ng("vba", "Sub Main()\nDim x\nx = 123abc\nEnd Sub");
  await ng("vba", "Sub Main()\nDim x As Integer _ ' comment\nx = 1\nEnd Sub");
  await ng("vba", "Sub Main()\nDim a\u00ADb As Integer\nEnd Sub", "U+00AD");
});

// ------------------------------------------------- XP-17 二重 BOM 継ぎ目・不可視文字名指し
test("XP-R10-17 decodeFile 剥離後の U+FEFF は名指しで止まる（実測ランタイム準拠）", async () => {
  await ng("c", "\uFEFFint main(){ return 0; }", "U+FEFF");
  await ng("cpp", "\uFEFFint main(){ return 0; }", "U+FEFF");
  await ng("r", "\uFEFFprint(1)", "U+FEFF");
  // バッチ53統合裁定：VBA は RG-60 N1 の確立契約（エンジン入口で先頭 BOM を
  // 1つだけ剥離する）が優先する。単独 BOM は剥離され動作し、2つ目の BOM は
  // 名指しで止まる（剥離は1回だけ、という本テストの主旨は VBA でも保持）。
  await ok("vba", "\uFEFFSub Main()\nDebug.Print 1\nEnd Sub", ["1"]);
  await ng("vba", "\uFEFF\uFEFFSub Main()\nDebug.Print 1\nEnd Sub", "U+FEFF");
  await ng("pseudo", "\uFEFFx ← 1", "U+FEFF");
  await ng("cmd", "\uFEFFecho 1", "U+FEFF");
  await ng("cloudformation", "\uFEFF{\n\"AWSTemplateFormatVersion\": \"2010-09-09\",\n\"Resources\": {}\n}", "U+FEFF");
  // JavaScript は ECMA-262 で U+FEFF が空白のため受理が正しい
  await ok("javascript", "\uFEFFconsole.log(1);", ["1"]);
});

// ------------------------------------------------- XP-18 16進浮動小数・R パイプ／raw 文字列
test("XP-R10-18 C／R の16進浮動小数と R の未対応名指し", async () => {
  await ok("c", "int main() { double x = 0x1p2; return 0; }");
  await ok("r", "print(0x1p2)", ["4"]);
  await ok("r", "print(0x1.8p1)", ["3"]);
  await ng("r", "print(c(1, 2, 3) |> sum())", "|>");
  await ng("r", "print(r\"(hello)\")", "raw");
});

// ------------------------------------------------- UC-XPARSE-4 裁定：PowerShell の全角スペース
test("UC-XPARSE-4 PowerShell 言語仕様 §2.2.4（Zs は空白）により U+3000 を受理", async () => {
  await ok("powershell", "$a\u3000=\u30001\nWrite-Output $a", ["1"]);
});
