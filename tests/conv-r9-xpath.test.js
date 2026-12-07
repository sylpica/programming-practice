// 収束判定ラウンド第8試行 XPATH レーン回帰テスト（土台 4861cd1）。
// 第7試行 XPATH-R8-1（派生未確定値の同一性）の兄弟表面の全数探しで
// 見つけた同根欠陥の是正を固定する。いずれも「素の unknown(source) は
// id = source になるため、表示文面が同じ別々の評価結果が条件精緻化で
// 同一視され、実現可能なパスが列挙から消える」欠陥である。是正は
// 被演算子由来の同一性（derivedUnknown／symbol／指紋つき id）への置換。
// あわせて C-01 の新規表面（R の repeat・Python calendar の kwargs
// 形態）と M-01（未確定条件で汎用エラーメッセージが漏れない）を固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { definition as psDefinition } from "../js/types/powershell/index.js";
import { applyAdvancedEngine as applyPsAdv } from "../js/types/powershell/advanced-engine.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const LIFT = { operations: 100000000, milliseconds: 120000 };
const run = async (id, code, model, limits) => {
  const d = getDefinition(id);
  return d.simulate(code, structuredClone(model || d.model.defaults), limits || LIFT);
};
const outs = (r) =>
  [...new Set((r.paths || []).map((p) => (p.outputs || []).map((o) => o.text ?? o).join("|")))].sort();
const GENERIC = "処理中に予期しないエラーが発生しました";

// ---------- XPATH-R9-1: C／C++ の単項演算（unsigned・~） ----------
test("R9-1 C/C++: unsigned short の単項マイナス結果どうしは独立（4パス）", async () => {
  // 是正箇所は C／C++ 共有の !managed 分岐。入力は cin で得る
  // （基礎 C の scanf は EOF モデルのため未確定の整数にならない）。
  const r = await run("cpp", `#include <iostream>
int main() {
  unsigned short a, b;
  std::cin >> a;
  std::cin >> b;
  int z = 0;
  if (-a > 10) { z += 1; }
  if (-b > 10) { z += 2; }
  std::cout << z << std::endl;
  return 0;
}`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0\n", "1\n", "2\n", "3\n"]);
});
test("R9-1 C++: unsigned int の単項マイナス結果どうしは独立（4パス）", async () => {
  const r = await run("cpp", `#include <iostream>
int main() {
  unsigned int a, b;
  std::cin >> a;
  std::cin >> b;
  int z = 0;
  if (-a > 10) { z += 1; }
  if (-b > 10) { z += 2; }
  std::cout << z << std::endl;
  return 0;
}`);
  assert.equal(r.paths.length, 4);
});
test("R9-1 C/C++: int の ~ 結果どうしは独立（4パス）", async () => {
  const r = await run("cpp", `#include <iostream>
int main() {
  int a, b;
  std::cin >> a;
  std::cin >> b;
  int z = 0;
  if (~a > 10) { z += 1; }
  if (~b > 10) { z += 2; }
  std::cout << z << std::endl;
  return 0;
}`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0\n", "1\n", "2\n", "3\n"]);
});
test("R9-1 C/C++: 同じ変数への単項マイナスの再評価は一貫する（2パス）", async () => {
  const r = await run("cpp", `#include <iostream>
int main() {
  unsigned short a;
  std::cin >> a;
  int z = 0;
  if (-a > 10) { z += 1; }
  if (-a > 10) { z += 2; }
  std::cout << z << std::endl;
  return 0;
}`);
  assert.equal(r.paths.length, 2);
  assert.deepEqual(outs(r), ["0\n", "3\n"]);
});

// ---------- XPATH-R9-2: C# の単項演算（managed） ----------
const csProg = (expr) => `using System;
class P { static void Main() {
  int a = int.Parse(Console.ReadLine());
  int b = int.Parse(Console.ReadLine());
  int x = 0;
  if (${expr("a")} > 10) { x += 1; }
  if (${expr("b")} > 10) { x += 2; }
  Console.WriteLine(x);
} }`;
test("R9-2 C#: 単項マイナス結果どうしは独立（4パス）", async () => {
  const r = await run("csharp", csProg((v) => `-${v}`));
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R9-2 C#: ~ 結果どうしは独立（4パス）", async () => {
  const r = await run("csharp", csProg((v) => `~${v}`));
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

// ---------- XPATH-R9-3: PowerShell ?? ----------
applyPsAdv(psDefinition);
const ps = (code) => psDefinition.simulate(code, structuredClone(psDefinition.model.defaults), LIFT);
test("R9-3 PS: ?? の結果どうし（異なる左辺）は独立（4パス）", async () => {
  const r = await ps(`$a = Read-Host "a"
$b = Read-Host "b"
$x = ($a ?? 0)
$y = ($b ?? 0)
$z = 0
if ($x -gt 5) { $z += 1 }
if ($y -gt 5) { $z += 2 }
Write-Output $z`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R9-3 PS: ?? の結果を変数経由で再読する場合は一貫する（2パス）", async () => {
  const r = await ps(`$a = Read-Host "a"
$x = ($a ?? 7)
$z = 0
if ($x -gt 5) { $z += 1 }
if ($x -gt 5) { $z += 2 }
Write-Output $z`);
  assert.equal(r.paths.length, 2);
  assert.deepEqual(outs(r), ["0", "3"]);
});

// ---------- XPATH-R9-4: Power Automate のファイル読み取り・追記 ----------
const pa = (actions) =>
  run("powerautomate", JSON.stringify({ name: "t", actions }));
test("R9-4 PAD: 異なる未確定パスの読み取り結果どうしは独立（4パス）", async () => {
  const r = await pa([
    { action: "Display input dialog", target: "P1", value: "q1" },
    { action: "Display input dialog", target: "P2", value: "q2" },
    { action: "Read text from file", target: "C1", value: "%P1%" },
    { action: "Read text from file", target: "C2", value: "%P2%" },
    { action: "Set variable", target: "Z", value: 0 },
    { action: "If", condition: "%C1% == \"y\"" },
    { action: "Increase variable", target: "Z", value: 1 },
    { action: "End" },
    { action: "If", condition: "%C2% == \"y\"" },
    { action: "Increase variable", target: "Z", value: 2 },
    { action: "End" },
    { action: "Display message", value: "%Z%" },
  ]);
  assert.equal(r.paths.length, 4);
});
test("R9-4 PAD: 別ファイルへの追記結果どうしは独立（4パス）", async () => {
  const r = await pa([
    { action: "Display input dialog", target: "C1", value: "q1" },
    { action: "Display input dialog", target: "C2", value: "q2" },
    { action: "Write text to file", target: "f1.txt", value: "%C1%", append: true },
    { action: "Write text to file", target: "f2.txt", value: "%C2%", append: true },
    { action: "Read text from file", target: "R1", value: "f1.txt" },
    { action: "Read text from file", target: "R2", value: "f2.txt" },
    { action: "Set variable", target: "Z", value: 0 },
    { action: "If", condition: "%R1% == \"y\"" },
    { action: "Increase variable", target: "Z", value: 1 },
    { action: "End" },
    { action: "If", condition: "%R2% == \"y\"" },
    { action: "Increase variable", target: "Z", value: 2 },
    { action: "End" },
    { action: "Display message", value: "%Z%" },
  ]);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

// ---------- XPATH-R9-5: VBA の Date／Now／Time ----------
test("R9-5 VBA: 2回の Now 読み取りへの交差制約は剪定されない（4パス）", async () => {
  const r = await run("vba", `Dim a
Dim b
a = Now
b = Now
Dim z As Long
z = 0
If a > DateSerial(2026, 1, 1) Then
  z = z + 1
End If
If b < DateSerial(2020, 1, 1) Then
  z = z + 2
End If
Debug.Print z`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R9-5 VBA: 2回の Now の等価は捏造されず名指しで止まる", async () => {
  const r = await run("vba", `Dim a
Dim b
a = Now
b = Now
Dim z As Long
z = 0
If a = b Then
  z = 1
End If
Debug.Print z`);
  assert.equal(r.paths.length, 1);
  const p = r.paths[0];
  assert.ok(
    String(p.stopReason || p.error?.message || "").includes("複数の未確定値"),
    JSON.stringify(p.error || p.stopReason),
  );
});
test("R9-5 VBA: 1回の Now 読み取りの再利用は一貫する（2パス）", async () => {
  const r = await run("vba", `Dim a
a = Now
Dim z As Long
z = 0
If a > DateSerial(2026, 1, 1) Then
  z = z + 1
End If
If a > DateSerial(2026, 1, 1) Then
  z = z + 2
End If
Debug.Print z`);
  assert.equal(r.paths.length, 2);
  assert.deepEqual(outs(r), ["0", "3"]);
});

// ---------- XPATH-R9-6: cmd の長大な連結結果 ----------
test("R9-6 cmd: 異なる長大な連結結果どうしは独立（4パス）", { timeout: 300000 }, async () => {
  let code = `@echo off
setlocal enabledelayedexpansion
set "s=x(y)"
set "t=p(q)"
`;
  for (let i = 0; i < 15; i++) code += `set s=%s%%s%\nset t=%t%%t%\n`;
  code += `set u=!s!!t!
set v=!t!!s!
set z=0
if "%u%"=="X" set /a z+=1
if "%v%"=="X" set /a z+=2
echo %z%`;
  const r = await run("cmd", code);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});
test("R9-6 cmd: 同じ長大な連結の再解決は一貫する（2パス）", { timeout: 300000 }, async () => {
  let code = `@echo off
setlocal enabledelayedexpansion
set "s=x(y)"
set "t=p(q)"
`;
  for (let i = 0; i < 15; i++) code += `set s=%s%%s%\nset t=%t%%t%\n`;
  code += `set u=!s!!t!
set z=0
if "%u%"=="X" set /a z+=1
if "%u%"=="X" set /a z+=2
echo %z%`;
  const r = await run("cmd", code);
  assert.equal(r.paths.length, 2);
  assert.deepEqual(outs(r), ["0", "3"]);
});

// ---------- C-01 新規表面 ----------
test("C-01新規: R の文位置 repeat を含む列挙は上限ちょうど2000", { timeout: 600000 }, async () => {
  const code = "z <- 0\nw <- 1\nfor (k in 1:11) {\n  repeat {\n    if (readline(\"q\") == \"y\") { z <- z + w }\n    break\n  }\n  w <- w * 2\n}\nprint(z)";
  const r = await run("r", code);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
  assert.equal(new Set(outs(r)).size, 2000);
});
test("C-01新規: R の式位置 repeat（分岐する本体）は汎用文言でなく名指しで止まる", async () => {
  const r = await run("r", "y <- repeat {\n  if (readline(\"q\") == \"y\") { z <- 1 }\n  break\n}");
  assert.equal(r.paths.length, 1);
  const p = r.paths[0];
  const msg = String(p.error?.message || "");
  assert.ok(msg.includes("式の位置の繰り返し"), msg);
  assert.ok(!msg.includes(GENERIC), msg);
});
const pyReady = (async () => {
  const py = getDefinition("python");
  mergeCatalog(py, await loadAdvanced(py));
  return py;
})();
test("C-01新規: Python calendar の kwargs 結果が条件に流れても分岐する（2パス）", { timeout: 300000 }, async () => {
  const py = await pyReady;
  const r = await py.simulate(
    "import calendar\ncal = calendar.TextCalendar()\nw = cal.monthdays2calendar(year=2024, month=2)\nz = 0\nif input(\"q\") == \"y\" and w[0][3][0] == 1:\n    z += 1\nprint(z)",
    structuredClone(py.model.defaults),
    LIFT,
  );
  assert.equal(r.paths.length, 2);
  assert.deepEqual((r.paths || []).map((p) => p.vars?.z).sort(), ["0", "1"]);
});
test("C-01新規: Python calendar kwargs 形の列挙は上限以下＋告知つき打ち切り（構造）", { timeout: 300000 }, async () => {
  const py = await pyReady;
  const seq = (f) => Array.from({ length: 11 }, (_, i) => f(i));
  const code = "import calendar\ncal = calendar.TextCalendar()\nz = 0\n" + seq((i) => `w = cal.monthdays2calendar(year=2024, month=2)\nif input("q${i}") == "y" and w[0][3][0] == 1:\n    z += ${2 ** i}`).join("\n") + "\nprint(z)";
  const r = await py.simulate(code, structuredClone(py.model.defaults), LIFT);
  assert.ok(r.paths.length <= 2000, String(r.paths.length));
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).length > 0);
  const o = (r.paths || []).map((p) => (p.outputs || []).map((x) => x.text ?? x).join("|"));
  assert.equal(new Set(o).size, o.length);
});
test("C-01再実測: 擬似言語の上限はちょうど2000（第7試行の標準形）", { timeout: 600000 }, async () => {
  const seq = (f) => Array.from({ length: 11 }, (_, i) => f(i));
  const code = "○整数型: f(" + seq((i) => `整数型: p${i}`).join(", ") + ")\n  整数型: z ← 0\n" + seq((i) => `  if (p${i} > 0)\n    z ← z + 1\n  endif`).join("\n") + "\n  return z";
  const r = await run("pseudo", code);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("2,000")), JSON.stringify(r.reasons));
});

// ---------- M-01: 未確定条件で汎用エラーメッセージが漏れない ----------
test("M-01: 是正表面の未確定条件で汎用エラーメッセージ漏出ゼロ", { timeout: 300000 }, async () => {
  const cases = [
    ["cpp", `#include <iostream>
int main() { unsigned short a; std::cin >> a; if (-a > 10) { std::cout << 1; } return 0; }`],
    ["csharp", csProg((v) => `-${v}`)],
    ["vba", "Dim a\na = Now\nIf a > DateSerial(2026, 1, 1) Then\n  Debug.Print 1\nEnd If"],
    ["cmd", "@echo off\nif %RANDOM% GTR 100 echo big"],
    ["r", "if (readline(\"q\") == \"y\") { print(1) }"],
    ["javascript", "let a = prompt(\"q\"); if (a === \"y\") { console.log(1); }"],
  ];
  for (const [id, code] of cases) {
    const r = await run(id, code);
    assert.ok(!JSON.stringify(r).includes(GENERIC), id);
  }
  const rps = await ps(`$a = Read-Host "a"
$x = ($a ?? 0)
if ($x -gt 5) { Write-Output 1 }`);
  assert.ok(!JSON.stringify(rps).includes(GENERIC), "powershell");
  const rpa = await pa([
    { action: "Display input dialog", target: "P1", value: "q1" },
    { action: "Read text from file", target: "C1", value: "%P1%" },
    { action: "If", condition: "%C1% == \"y\"" },
    { action: "Display message", value: "hit" },
    { action: "End" },
  ]);
  assert.ok(!JSON.stringify(rpa).includes(GENERIC), "powerautomate");
});
