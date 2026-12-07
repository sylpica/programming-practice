// 収束判定ラウンド第9試行 XPATH レーン（XPATH-R10-1〜14）の修正バッチ53
// 回帰テスト（土台 7731043）。いずれも監査プローブで実測した欠陥の再現
// ケースを固定する：未確定値の素通し・ID 流用による虚偽相関／恒真捏造／
// パス欠落、カスタムループの無言打ち切り、表示表面間の不整合。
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
async function run(id, code, model) {
  const d = getDefinition(id);
  const m = structuredClone(model || d.model.defaults);
  if (id === "autohotkey" && !model) m.event = null;
  return d.simulate(code, m, LIFT);
}
const outs = (r) =>
  (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text ?? o).join("|")).sort();
const vars = (r, k) => (r.paths || []).map((p) => p.vars?.[k]).sort();
const hasPathError = (r) =>
  Boolean(r.error) || (r.paths || []).some((p) => p.error);
// 恒真捏造の解消形：捏造した確定値を出さず、正直な未対応停止になること。
const assertNotFabricated = (r, fabricated) => {
  assert.ok(
    hasPathError(r) || !outs(r).every((o) => fabricated.includes(o)),
    `捏造値 ${JSON.stringify(fabricated)} が残っている: ${JSON.stringify(outs(r))}`,
  );
};
const paModel = () => {
  const m = structuredClone(getDefinition("powerapps").model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};

// ---------- XPATH-R10-1: カスタムループの無言打ち切り ----------
test("R10-1 C++: 範囲ベース for のパス上限は告知つきで 2000 に止まる", async () => {
  const items = Array.from({ length: 11 }, (_, i) => i + 1).join(", ");
  const r = await run("cpp", `#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {${items}};
  int z = 0;
  for (int x : v) {
    int a;
    std::cin >> a;
    if (a > 0) { z += x; }
  }
  std::cout << z << std::endl;
  return 0;
}`);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});
test("R10-1 AutoHotkey: for-in のパス上限は告知つきで 2000 に止まる", async () => {
  const r = await run("autohotkey", `#Requires AutoHotkey v2.0
arr := [1,2,3,4,5,6,7,8,9,10,11]
z := 0
for k, v in arr {
  if (InputBox("q").Value = "y") {
    z := z + v
  }
}
MsgBox(z)`);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});
test("R10-1 R: for の回数上限は truncated を伴う", async () => {
  const r = await run("r", `z <- 0
for (i in 1:150) {
  z <- z + 1
}
print(z)`);
  assert.equal(r.truncated, true);
  assert.ok((r.paths[0].trace || []).some((t) => t.kind === "limit"));
});
test("R10-1 UI.Vision: do ... repeatIf の未確定条件は代表パスで打ち切り告知する", async () => {
  const code = JSON.stringify({
    Name: "t",
    Commands: [
      { Command: "open", Target: "https://example.test/form", Value: "" },
      { Command: "prompt", Target: "q", Value: "ans" },
      { Command: "do", Target: "", Value: "" },
      { Command: "echo", Target: "x", Value: "" },
      { Command: "repeatIf", Target: '"${ans}" == "y"', Value: "" },
    ],
  });
  const r = await run("uivision", code);
  assert.equal(r.truncated, true);
  assert.ok(r.paths.length <= 10, `paths=${r.paths.length}`);
});

// ---------- XPATH-R10-2: Power Apps ----------
test("R10-2 Power Apps: Not(c) は c と相補になる（演算子形と一致）", async () => {
  const r = await run("powerapps", `Set(x, 0); Set(c, In1.Text = "y"); If(c, Set(x, x + 1)); If(Not(c), Set(x, x + 2))`, paModel());
  assert.deepEqual(vars(r, "x"), [1, 2]);
});
test("R10-2 Power Apps: And(u, false) は偽で確定し、Or(u, true) は真で確定する", async () => {
  const r1 = await run("powerapps", `Set(x, 0); If(And(In1.Text = "y", false), Set(x, 1))`, paModel());
  assert.equal(r1.paths.length, 1);
  assert.deepEqual(vars(r1, "x"), [0]);
  const r2 = await run("powerapps", `Set(x, 0); If(Or(In1.Text = "y", true), Set(x, 1))`, paModel());
  assert.equal(r2.paths.length, 1);
  assert.deepEqual(vars(r2, "x"), [1]);
});
test("R10-2 Power Apps: And(u1, u2) は第2引数を破棄しない", async () => {
  const r = await run("powerapps", `Set(x, 0); If(In1.Text = "y", Set(x, x + 1)); If(And(In1.Text = "y", In2.Text = "y"), Set(x, x + 2))`, paModel());
  assert.deepEqual(vars(r, "x"), [0, 1, 3]);
});
test("R10-2 Power Apps: IsBlank(u) と u = \"\" は同時成立しうる", async () => {
  const r = await run("powerapps", `Set(x, 0); If(IsBlank(In1.Text) = true, Set(x, x + 1)); If(In1.Text = "", Set(x, x + 2))`, paModel());
  assert.deepEqual(vars(r, "x"), [0, 1, 2, 3]);
});
test("R10-2 Power Apps: in 演算子の2つの比較は独立", async () => {
  const r = await run("powerapps", `Set(x, 0); If(In1.Text in "abc", Set(x, x + 1)); If(In1.Text in "xyz", Set(x, x + 2))`, paModel());
  assert.deepEqual(vars(r, "x"), [0, 1, 2, 3]);
});
test("R10-2 Power Apps: 高度層 Len(u) と u 自身の条件は同時成立しうる", async () => {
  const r = await run("powerapps", `Set(x, 0); If(Len(In1.Text) = 5, Set(x, x + 1)); If(In1.Text = "hello", Set(x, x + 2))`, paModel());
  assert.deepEqual(vars(r, "x"), [0, 1, 2, 3]);
});
test("R10-2 Power Apps: Value(u) と Text(a) は引数自身と同一視されない", async () => {
  const r1 = await run("powerapps", `Set(x, 0); If(Value(In1.Text) = 5, Set(x, x + 1)); If(In1.Text = "5", Set(x, x + 2))`, paModel());
  assert.deepEqual(vars(r1, "x"), [0, 1, 2, 3]);
  const r2 = await run("powerapps", `Set(a, Rand() - 0.5); Set(x, 0); If(Text(a) = "0.5", Set(x, x + 1)); If(a = 0.5, Set(x, x + 2))`, paModel());
  assert.deepEqual(vars(r2, "x"), [0, 1, 2, 3]);
});
test("R10-2 Power Apps: Sum(a, 10) = a は恒真にならない", async () => {
  const r = await run("powerapps", `Set(a, Rand()); Set(x, 0); If(Sum(a, 10) = a, Set(x, 1))`, paModel());
  assert.ok(hasPathError(r) || !vars(r, "x").every((v) => v === 1));
});

// ---------- XPATH-R10-3: R 単項演算子 ----------
test("R10-3 R: !(a > 10) は (a > 10) と相補になる", async () => {
  const r = await run("r", `a <- readline("a")
z <- 0
if (a > 10) { z <- z + 1 }
if (!(a > 10)) { z <- z + 2 }
print(z)`);
  assert.deepEqual(outs(r), ["c(1)", "c(2)"]);
});
test("R10-3 R: -a == a は恒真にならない", async () => {
  const r = await run("r", `a <- readline("a")
z <- 0
if (-a == a) { z <- 1 }
print(z)`);
  assertNotFabricated(r, ["1"]);
});
test("R10-3 R: a < -10 と -a > 5 は同時成立しうる", async () => {
  const r = await run("r", `a <- readline("a")
z <- 0
if (a < -10) { z <- z + 1 }
if (-a > 5) { z <- z + 2 }
print(z)`);
  assert.ok(outs(r).includes("c(3)"), JSON.stringify(outs(r)));
});

// ---------- XPATH-R10-4: C ライブラリ・暗黙変換 ----------
test("R10-4 C: sqrt(a) と a 自身の条件は独立に組み合わさる", async () => {
  const r = await run("c", `#include <stdio.h>
#include <stdlib.h>
#include <math.h>
int main() {
  double a = rand();
  int z = 0;
  if (a > 100) { z += 1; }
  if (sqrt(a) < 20) { z += 2; }
  printf("%d\\n", z);
  return 0;
}`);
  assert.deepEqual(outs(r), ["0\n", "1\n", "2\n", "3\n"]);
});
test("R10-4 C: isalpha(a) と isdigit(a) は排反に扱われる", async () => {
  const r = await run("c", `#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>
int main() {
  int a = rand();
  int z = 0;
  if (isalpha(a)) { z += 1; }
  if (isdigit(a)) { z += 2; }
  printf("%d\\n", z);
  return 0;
}`);
  assert.deepEqual(outs(r), ["0\n", "1\n", "2\n", "3\n"]);
});
test("R10-4 C: fabs(a) == a / abs(a) == a は恒真にならない", async () => {
  const r1 = await run("c", `#include <stdio.h>
#include <stdlib.h>
#include <math.h>
int main() {
  double a = rand() - 100;
  int z = 0;
  if (fabs(a) == a) { z = 1; }
  printf("%d\\n", z);
  return 0;
}`);
  assertNotFabricated(r1, ["1\n"]);
  const r2 = await run("c", `#include <stdio.h>
#include <stdlib.h>
int main() {
  int a = rand() - 100;
  int z = 0;
  if (abs(a) == a) { z = 1; }
  printf("%d\\n", z);
  return 0;
}`);
  assertNotFabricated(r2, ["1\n"]);
});
test("R10-4 C: 暗黙変換 unsigned char c = a は a と別値になる", async () => {
  const r = await run("c", `#include <stdio.h>
#include <stdlib.h>
int main() {
  int a = rand() - 100;
  unsigned char c = a;
  int z = 0;
  if (a < 0) { z += 1; }
  if (c > 100) { z += 2; }
  printf("%d\\n", z);
  return 0;
}`);
  assert.deepEqual(outs(r), ["0\n", "1\n", "2\n", "3\n"]);
});
test("R10-4 C++: 暗黙変換 int m = x で m == x は恒真にならない", async () => {
  const r = await run("cpp", `#include <iostream>
int main() {
  double x;
  std::cin >> x;
  int m = x;
  int z = 0;
  if (m == x) { z = 1; }
  std::cout << z << std::endl;
  return 0;
}`);
  assertNotFabricated(r, ["1\n"]);
});

// ---------- XPATH-R10-5: JavaScript ----------
test("R10-5 JS: Math.pow(a, 2) と Math.pow(a, 3) は独立", async () => {
  const r = await run("javascript", `let a = Number(prompt("a"));
let z = 0;
if (Math.pow(a, 2) === 4) { z += 1; }
if (Math.pow(a, 3) === 8) { z += 2; }
console.log(z);`);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R10-5 JS: startsWith('a') と startsWith('b') は独立", async () => {
  const r = await run("javascript", `let s = prompt("s");
let z = 0;
if (s.startsWith("a")) { z += 1; }
if (s.startsWith("b")) { z += 2; }
console.log(z);`);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R10-5 JS: join と JSON.stringify は他要素を無視しない", async () => {
  const r1 = await run("javascript", `let a = prompt("a");
let z = 0;
if ([a, "1"].join(",") === [a, "2"].join(",")) { z = 1; }
console.log(z);`);
  assertNotFabricated(r1, ["1"]);
  const r2 = await run("javascript", `let a = prompt("a");
let z = 0;
if (JSON.stringify([a, 1]) === JSON.stringify([a, 2])) { z = 1; }
console.log(z);`);
  assertNotFabricated(r2, ["1"]);
});

// ---------- XPATH-R10-6: C# ----------
test("R10-6 C#: Char.IsDigit と Char.IsLetter は独立", async () => {
  const r = await run("csharp", `using System;
class P {
  static void Main() {
    int a = int.Parse(Console.ReadLine());
    char c = (char)a;
    int z = 0;
    if (Char.IsDigit(c)) { z += 1; }
    if (Char.IsLetter(c)) { z += 2; }
    Console.WriteLine(z);
  }
}`);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R10-6 C#: Convert.ToDecimal と Convert.ToString は同時成立しうる", async () => {
  const r = await run("csharp", `using System;
class P {
  static void Main() {
    string s = Console.ReadLine();
    int z = 0;
    if (Convert.ToDecimal(s) == 5) { z += 1; }
    if (Convert.ToString(s) == "5") { z += 2; }
    Console.WriteLine(z);
  }
}`);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R10-6 C#: StringBuilder.Append(未確定) 後の ToString は捏造されない", async () => {
  const r = await run("csharp", `using System;
using System.Text;
class P {
  static void Main() {
    StringBuilder sb = new StringBuilder("hi");
    sb.Append(Console.ReadLine());
    Console.WriteLine(sb.ToString());
  }
}`);
  assert.equal(r.paths.length, 1);
  assert.ok(!outs(r).includes("hi"), JSON.stringify(outs(r)));
  assert.ok(outs(r)[0].includes("実行時に決まる"), JSON.stringify(outs(r)));
});

// ---------- XPATH-R10-7: VBA ファイル I/O・長大文字列 ----------
const vbaUnknownFile = (body) => `Open "a.txt" For Output As #1
Print #1, InputBox("x")
Close #1
Open "a.txt" For Input As #1
${body}`;
test("R10-7 VBA: 2回の Line Input は独立した値になる", async () => {
  const r = await run("vba", vbaUnknownFile(`Dim l1 As String, l2 As String, z As Long
Line Input #1, l1
Line Input #1, l2
z = 0
If l1 = "a" Then
  z = z + 1
End If
If l2 = "a" Then
  z = z + 2
End If
Debug.Print z`));
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R10-7 VBA: LOF(1) と LOF(2) は独立", async () => {
  const r = await run("vba", `Open "a.txt" For Output As #1
Print #1, InputBox("x")
Close #1
Open "b.txt" For Output As #2
Print #2, InputBox("y")
Close #2
Open "a.txt" For Input As #1
Open "b.txt" For Input As #2
Dim z As Long
z = 0
If LOF(1) > 10 Then
  z = z + 1
End If
If LOF(2) > 10 Then
  z = z + 2
End If
Debug.Print z`);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R10-7 VBA: Space(250000) = Space(300000) は恒真にならない", async () => {
  const r = await run("vba", `Dim u As String, v As String, z As Long
u = Space(250000)
v = Space(300000)
z = 0
If u = v Then
  z = 1
End If
Debug.Print z`);
  assertNotFabricated(r, ["1"]);
});
test("R10-7 VBA: FileAttr(1, 2) = FileAttr(2, 2) は恒真にならない", async () => {
  const r = await run("vba", `Open "a.txt" For Input As #1
Open "b.txt" For Input As #2
Dim z As Long
z = 0
If FileAttr(1, 2) = FileAttr(2, 2) Then
  z = 1
End If
Debug.Print z`);
  assertNotFabricated(r, ["1"]);
});

// ---------- XPATH-R10-8: 文字列展開・Number() ----------
test("R10-8 UI.Vision: foo_${a} と bar_${a} は別文字列として扱われる", async () => {
  const code = JSON.stringify({
    Name: "t",
    Commands: [
      { Command: "open", Target: "https://example.test/form", Value: "" },
      { Command: "prompt", Target: "q", Value: "a" },
      { Command: "store", Target: "foo_${a}", Value: "s1" },
      { Command: "store", Target: "bar_${a}", Value: "s2" },
      { Command: "store", Target: "0", Value: "z" },
      { Command: "if", Target: '"${s1}" == "foo_x"', Value: "" },
      { Command: "echo", Target: "A", Value: "" },
      { Command: "endif", Target: "", Value: "" },
      { Command: "if", Target: '"${s2}" == "bar_x"', Value: "" },
      { Command: "echo", Target: "B", Value: "" },
      { Command: "endif", Target: "", Value: "" },
    ],
  });
  const r = await run("uivision", code);
  assert.ok(outs(r).includes("A|B"), JSON.stringify(outs(r)));
});
test("R10-8 PAD: foo_%A% と bar_%A% は別文字列として扱われる", async () => {
  const code = JSON.stringify({
    name: "t",
    actions: [
      { action: "Display input dialog", target: "A", value: "q" },
      { action: "Set variable", target: "S1", value: "foo_%A%" },
      { action: "Set variable", target: "S2", value: "bar_%A%" },
      { action: "Set variable", target: "Z", value: 0 },
      { action: "If", condition: '%S1% == "foo_x"' },
      { action: "Increase variable", target: "Z", value: 1 },
      { action: "End" },
      { action: "If", condition: '%S2% == "bar_x"' },
      { action: "Increase variable", target: "Z", value: 2 },
      { action: "End" },
      { action: "Display message", value: "%Z%" },
    ],
  });
  const r = await run("powerautomate", code);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R10-8 UI.Vision: Number(ans) と ans 自身の条件は同時成立しうる", async () => {
  const code = JSON.stringify({
    Name: "t",
    Commands: [
      { Command: "open", Target: "https://example.test/form", Value: "" },
      { Command: "prompt", Target: "q", Value: "ans" },
      { Command: "if", Target: 'Number("${ans}") == 5', Value: "" },
      { Command: "echo", Target: "N", Value: "" },
      { Command: "endif", Target: "", Value: "" },
      { Command: "if", Target: '"${ans}" == "5"', Value: "" },
      { Command: "echo", Target: "S", Value: "" },
      { Command: "endif", Target: "", Value: "" },
    ],
  });
  const r = await run("uivision", code);
  assert.ok(outs(r).includes("N|S"), JSON.stringify(outs(r)));
});

// ---------- XPATH-R10-9: PowerShell Test-Path ----------
test("R10-9 PowerShell: 引数なし Set-Location 後の Test-Path は真偽を捏造しない", async () => {
  const r = await run("powershell", `Set-Location
Write-Output (Test-Path "anything.txt")
Write-Output (Test-Path "anything.txt" -PathType Leaf)`);
  assert.ok(!outs(r).includes("True|False"), JSON.stringify(outs(r)));
  const r2 = await run("powershell", `Set-Location
$z = 0
if (Test-Path "a.txt") { $z += 1 }
if (Test-Path "b.txt") { $z += 2 }
Write-Output $z`);
  assert.deepEqual(outs(r2), ["0", "1", "2", "3"]);
});

// ---------- XPATH-R10-10: cmd 数値比較 ----------
test("R10-10 cmd: GTR 5 かつ LSS 10 の正当パスが残り、不可能パスは出ない", async () => {
  const mk = (hi, lo) => `@echo off
set a=%RANDOM%
set y=0
if %a% GTR ${hi} (
  if %a% LSS ${lo} (
    set y=1
  ) else (
    set y=2
  )
) else (
  set y=3
)
echo %y%`;
  const r1 = await run("cmd", mk(5, 10));
  assert.deepEqual(outs(r1), ["1", "2", "3"]);
  const r2 = await run("cmd", mk(10, 5));
  assert.deepEqual(outs(r2), ["2", "3"]);
});

// ---------- XPATH-R10-11: ImageJ 論理演算 ----------
test("R10-11 ImageJ: !(a > 10) は (a > 10) と相補になる", async () => {
  const r = await run("imagej", `a = getNumber("a", 0);
z = 0;
if (a > 10) { z = z + 1; }
if (!(a > 10)) { z = z + 2; }
print(z);`);
  assert.deepEqual(outs(r), ["1", "2"]);
});
test("R10-11 ImageJ: (a > 10) && (a < 5) の真分岐は列挙されない", async () => {
  const r = await run("imagej", `a = getNumber("a", 0);
z = 0;
if ((a > 10) && (a < 5)) { z = 1; }
print(z);`);
  assert.deepEqual(outs(r), ["0"]);
});

// ---------- XPATH-R10-12: AHK FormatTime ----------
test("R10-12 AHK: FormatTime のロケール書式指定子が違えば同一視されない", async () => {
  const r = await run("autohotkey", `a := FormatTime("20260101120000", "Time")
b := FormatTime("20260101120000", "ShortDate")
z := 0
if (a = b) { z := 1 }
MsgBox(z)`);
  assertNotFabricated(r, ["1"]);
});

// ---------- XPATH-R10-13: VBA 手順数上限 ----------
test("R10-13 VBA: 手順数上限到達時は kind: limit の手順が残る", async () => {
  const code = ["Dim s As Long", ...Array.from({ length: 700 }, () => "s = s + 1")].join("\n");
  const r = await run("vba", code);
  assert.equal(r.truncated, true);
  assert.ok((r.paths[0].trace || []).some((t) => t.kind === "limit"));
});

// ---------- XPATH-R10-14: 擬似言語 else 行帰属 ----------
test("R10-14 擬似: else の手順は else 行（6行目）に帰属する", async () => {
  const d = getDefinition("pseudo");
  const tpl = d.templates.find((t) => t.id === "pseudo-fee");
  const r = await run("pseudo", tpl.code);
  const elseSteps = (r.paths || []).flatMap((p) =>
    (p.trace || []).filter((t) => String(t.text).includes("else の処理を実行します")),
  );
  assert.ok(elseSteps.length > 0);
  assert.ok(elseSteps.every((t) => t.line === 6), JSON.stringify(elseSteps));
});
