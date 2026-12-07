// 収束判定ラウンド第7試行 XPATH レーン（パス列挙と条件判定）の回帰テスト。
//
// 欠陥 XPATH-R8-1（固定 id の素の派生未確定値による虚偽相関の一般形）：
// 第6試行の XPATH-R7-1（UI.Vision prompt の固定 id "prompt"）と同根。
// 素の unknown(source) は id = source になるため、同じ source で作られた
// 独立な派生結果（条件演算子の結果・添字参照・関数戻り値など）が
// refineCondition 上で同一原子として扱われ、実現可能なパスが列挙から
// 消えていた（2分岐×2 が {0,3} の2パスに潰れる）。出来事源（乱数・
// 時刻・利用者応答）は api.freshUnknown（発生順 id）へ、純粋な派生は
// オペランドの同一性から id を導く derivedUnknown へ是正した。
// 対象：core/script.js、JavaScript（基本・高度）、c-family（C/C++）、
// C# 高度、AutoHotkey（基本・高度）、R、PowerShell、Power Apps。
//
// 欠陥 XPATH-R8-2（擬似言語に条件精緻化が存在しない）：
// pseudo エンジンは未確定条件を無条件に真・偽へ割り、同じ条件の
// 再評価や矛盾する条件の組でも実現不可能なパスを残し、トレースが
// 自己矛盾する仮定を並べていた。共有基盤 refineCondition を
// branchOnCondition へ接続し、状態に domains を保持させた
// （glyph ≠/≦/≧/× は読み替え、÷ は切り捨て除算のため読み替えず
// 述語照合に委ねる）。未確定値には生成ごとの一意な id を持たせ、
// 引数の原子は束縛時の生成物を保持するため再読み出しでも安定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine as applyAhk } from "../js/types/autohotkey/advanced-engine.js";
import { applyAdvancedEngine as applyPaAdv } from "../js/types/powerapps/advanced-engine.js";
import { definition as psDefinition } from "../js/types/powershell/index.js";
import { applyAdvancedEngine as applyPsAdv } from "../js/types/powershell/advanced-engine.js";

const run = async (id, code, model, limits) => {
  const d = getDefinition(id);
  return d.simulate(code, structuredClone(model || d.model.defaults), limits);
};
const LIFT = { operations: 100000000, milliseconds: 120000 };
const outs = (r) =>
  [...new Set((r.paths || []).map((p) => (p.outputs || []).map((o) => o.text ?? o).join("|")))].sort();

// ---------- XPATH-R8-1：JavaScript の派生未確定値は発生ごとに独立 ----------
test("R8-1 JS: 条件演算子の結果どうしは独立（4パス全列挙）", async () => {
  const r = await run("javascript", `let p = prompt("p"); let q = prompt("q");
let a = p === "y" ? 1 : 0; let b = q === "y" ? 1 : 0; let x = 0;
if (a === 1) { x += 1; } if (b === 1) { x += 2; } console.log(x);`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

test("R8-1 JS: 同じ条件演算子を再評価しても相関は保たれる（過剰列挙なし）", async () => {
  const r = await run("javascript", `let p = prompt("p"); let x = 0;
if ((p === "y" ? 1 : 0) === 1) { x += 1; } if ((p === "y" ? 1 : 0) === 1) { x += 2; } console.log(x);`);
  assert.equal(r.paths.length, 2);
  assert.deepEqual(outs(r), ["0", "3"]);
});

test("R8-1 JS: 添字参照の結果どうしは独立", async () => {
  const r = await run("javascript", `let o = { A: 1, B: 2 };
let k1 = prompt("k1"); let k2 = prompt("k2"); let a = o[k1]; let b = o[k2]; let x = 0;
if (a === 1) { x += 1; } if (b === 1) { x += 2; } console.log(x);`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

test("R8-1 JS: Math.random は呼び出しごとに独立", async () => {
  const r = await run("javascript", `let x = 0;
if (Math.random() > 0.5) { x += 1; } if (Math.random() > 0.5) { x += 2; } console.log(x);`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

// ---------- XPATH-R8-1：C / C++ / C# ----------
test("R8-1 C++: 条件演算子の結果どうしは独立", async () => {
  const r = await run("cpp", `#include <iostream>
#include <string>
int main() {
  std::string p, q;
  std::cin >> p >> q;
  int a = (p == "y") ? 1 : 0;
  int b = (q == "y") ? 1 : 0;
  int x = 0;
  if (a == 1) { x += 1; }
  if (b == 1) { x += 2; }
  std::cout << x << std::endl;
  return 0;
}`, null, LIFT);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0\n", "1\n", "2\n", "3\n"]);
});

test("R8-1 C#: int.Parse の結果どうしは独立", async () => {
  const r = await run("csharp", `using System;
class Program {
  static void Main() {
    int a = int.Parse(Console.ReadLine());
    int b = int.Parse(Console.ReadLine());
    int x = 0;
    if (a > 10) { x += 1; }
    if (b > 10) { x += 2; }
    Console.WriteLine(x);
  }
}`, null, LIFT);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
  const p = r.paths[0];
  const vars = p.vars || p.model?.variables || {};
  assert.notEqual(vars.a?.id, vars.b?.id);
});

// ---------- XPATH-R8-1：AutoHotkey 高度 ----------
const ahkRun = async (code) => {
  const d = getDefinition("autohotkey");
  applyAhk(d);
  return d.simulate(code, { ...structuredClone(d.model.defaults), event: null }, LIFT);
};

test("R8-1 AHK: Random は呼び出しごとに独立", async () => {
  const r = await ahkRun(`#Requires AutoHotkey v2.0
a := Random(1, 100)
b := Random(1, 100)
x := 0
if (a > 50) {
    x := x + 1
}
if (b > 50) {
    x := x + 2
}
MsgBox(x)`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

test("R8-1 AHK: StrLen(InputBox) の結果どうしは独立", async () => {
  const r = await ahkRun(`#Requires AutoHotkey v2.0
a := StrLen(InputBox("q1").Value)
b := StrLen(InputBox("q2").Value)
x := 0
if (a > 2) {
    x := x + 1
}
if (b > 2) {
    x := x + 2
}
MsgBox(x)`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

test("R8-1 AHK: 揮発性組込み変数 A_TickCount は読み取りごとに独立、静的な A_ScriptName は一貫", async () => {
  const r = await ahkRun(`#Requires AutoHotkey v2.0
a := A_TickCount
b := A_TickCount
x := 0
if (a > 100) {
    x := x + 1
}
if (b > 100) {
    x := x + 2
}
MsgBox(x)`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
  const r2 = await ahkRun(`#Requires AutoHotkey v2.0
a := A_ScriptName
b := A_ScriptName
x := 0
if (a = b) {
    x := 1
}
MsgBox(x)`);
  assert.equal(r2.paths.length, 1);
  assert.deepEqual(outs(r2), ["1"]);
});

// ---------- XPATH-R8-1：R ----------
test("R8-1 R: 添字由来・c() 由来の if 式の結果どうしは独立", async () => {
  const r = await run("r", `v <- c(10, 20, 30)
k1 <- readline("k1"); k2 <- readline("k2")
a <- v[k1]; b <- v[k2]
x <- 0
if (a == 10) { x <- x + 1 }
if (b == 10) { x <- x + 2 }
print(x)`);
  assert.equal(r.paths.length, 4);
  const r2 = await run("r", `s1 <- readline("s1"); s2 <- readline("s2")
u <- if (s1 == "y") 1 else 0
w <- if (s2 == "y") 1 else 0
x <- 0
if (u == 1) { x <- x + 1 }
if (w == 1) { x <- x + 2 }
print(x)`);
  assert.equal(r2.paths.length, 4);
});

// ---------- XPATH-R8-1：Power Apps ----------
test("R8-1 PowerApps: Rand は呼び出しごとに独立、Now() = Now() は捏造せず名称つきで停止", async () => {
  const d = getDefinition("powerapps");
  applyPaAdv(d, null);
  const r = await d.simulate(`Set(a, Rand()); Set(b, Rand()); Set(x, 0);
If(a > 0.5, Set(x, x + 1)); If(b > 0.5, Set(x, x + 2))`, structuredClone(d.model.defaults), LIFT);
  assert.equal(r.paths.length, 4);
  assert.deepEqual([...new Set(r.paths.map((p) => p.vars.x))].sort(), [0, 1, 2, 3]);
  assert.notEqual(r.paths[0].vars.a.id, r.paths[0].vars.b.id);
  const r2 = await d.simulate(`Set(a, Now()); Set(b, Now()); Set(x, If(a = b, 1, 0))`, structuredClone(d.model.defaults), LIFT);
  const errs = [r2.error, ...(r2.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message || String(e)).join(" ");
  assert.ok(errs.includes("未対応"), "Now() = Now() は未対応として停止すること: " + errs);
  assert.ok(!(r2.paths || []).some((p) => p.vars?.x === 1), "Now() = Now() を恒真に捏造しないこと");
});

// ---------- XPATH-R8-1：PowerShell ----------
test("R8-1 PS: 三項演算子の結果どうしは独立", async () => {
  const r = await run("powershell", `$a = Read-Host "a"
$b = Read-Host "b"
$t1 = ($a -eq "y") ? 1 : 0
$t2 = ($b -eq "y") ? 1 : 0
$x = 0
if ($t1 -eq 1) { $x += 1 }
if ($t2 -eq 1) { $x += 2 }
Write-Output $x`, null, LIFT);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

test("R8-1 PS高度: null 条件アクセスの結果どうしは独立", async () => {
  applyPsAdv(psDefinition);
  const r = psDefinition.simulate(`$a = Read-Host "a"
$b = Read-Host "b"
$l1 = ($a?.Length)
$l2 = ($b?.Length)
$x = 0
if ($l1 -gt 2) { $x += 1 }
if ($l2 -gt 2) { $x += 2 }
Write-Output $x`, structuredClone(psDefinition.model.defaults), LIFT);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(outs(r), ["0", "1", "2", "3"]);
});

// ---------- XPATH-R8-2：擬似言語の条件精緻化 ----------
const pseudoRet = (r) => (r.paths || []).map((p) => p.vars?.x?.v ?? p.vars?.x);
const pseudoRun = (body) => run("pseudo", `○整数型: f(整数型: p)\n${body}\n  return x`);

test("R8-2 擬似: 同じ条件の再評価は仮定が一貫する（2パス）", async () => {
  const r = await pseudoRun(`  整数型: x ← 0
  if (p > 10)
    x ← x + 1
  endif
  if (p > 10)
    x ← x + 2
  endif`);
  assert.equal(r.paths.length, 2);
  assert.deepEqual(pseudoRet(r).sort(), [0, 3]);
});

test("R8-2 擬似: 矛盾する条件の組は到達不可能な結果を列挙しない（3パス）", async () => {
  const r = await pseudoRun(`  整数型: x ← 0
  if (p > 10)
    x ← x + 1
  endif
  if (p < 5)
    x ← x + 2
  endif`);
  assert.equal(r.paths.length, 3);
  assert.deepEqual(pseudoRet(r).sort(), [0, 1, 2]);
});

test("R8-2 擬似: 複合条件の矛盾は真側を剪定する（1パス）", async () => {
  const r = await pseudoRun(`  整数型: x ← 0
  if (p > 10 and p < 5)
    x ← 3
  endif`);
  assert.equal(r.paths.length, 1);
  assert.deepEqual(pseudoRet(r), [0]);
});

test("R8-2 擬似: 独立な引数の条件は過剰に剪定しない（4パス）", async () => {
  const r = await run("pseudo", `○整数型: f(整数型: p, 整数型: q)
  整数型: x ← 0
  if (p > 10)
    x ← x + 1
  endif
  if (q > 10)
    x ← x + 2
  endif
  return x`);
  assert.equal(r.paths.length, 4);
  assert.deepEqual(pseudoRet(r).sort(), [0, 1, 2, 3]);
});

test("R8-2 擬似: 否定した条件の再評価は一貫する（2パス）", async () => {
  const r = await pseudoRun(`  整数型: x ← 0
  if (p > 10)
    x ← x + 1
  endif
  if (not (p > 10))
    x ← x + 2
  endif`);
  assert.equal(r.paths.length, 2);
  assert.deepEqual(pseudoRet(r).sort(), [1, 2]);
});

test("R8-2 擬似: ÷ を含む条件の再評価も構造照合で一貫する（2パス）", async () => {
  const r = await pseudoRun(`  整数型: x ← 0
  if (p ÷ 2 > 3)
    x ← x + 1
  endif
  if (p ÷ 2 > 3)
    x ← x + 2
  endif`);
  assert.equal(r.paths.length, 2);
  assert.deepEqual(pseudoRet(r).sort(), [0, 3]);
});
