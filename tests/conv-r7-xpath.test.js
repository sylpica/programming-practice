// 収束判定ラウンド第6試行 XPATH レーン（C群＋N-01）の回帰テスト。
// 欠陥 XPATH-R7-1（UI.Vision prompt 回答の虚偽相関）：prompt コマンドと
// クリックダイアログの回答が、発生ごとに独立した入力イベントであるにも
// かかわらず固定 id "prompt" の未確定値として作られていたため、2回目以降の
// 回答への条件が1回目の仮定で精緻化され、実現可能なパス（片方だけ該当
// する組み合わせ）が列挙から消えていた。api.freshUnknown（発生順の新鮮な
// id）へ是正。PAD の入力ダイアログ（発生順 id）・JS prompt と同型になる。
// あわせて C-01（パス上限2000）の未実測種別の実測、Python／ImageJ の
// 上限の構造的確認（時間予算が先に効く環境では件数でなく上限と告知を固定）、
// WDL の決定性、ImageJ R6-1／R6-2 是正への別経路攻撃、未確定条件バッテリーの
// 新表面（AHK ??／??=、UI.Vision 複合条件）での汎用文言不在を固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine as applyCAdvanced } from "../js/types/c/advanced-engine.js";

const run = async (id, code, model, limits) => {
  const d = getDefinition(id);
  return d.simulate(code, structuredClone(model || d.model.defaults), limits);
};
const LIFT = { operations: 100000000, milliseconds: 120000 };
const seq = (f) => Array.from({ length: 11 }, (_, i) => f(i));

// ---------- XPATH-R7-1：UI.Vision prompt 回答は発生ごとに独立 ----------
const uiCode = (cmds) => JSON.stringify({ Name: "t", Commands: [{ Command: "open", Target: "https://example.test/form", Value: "" }, ...cmds] });
const uiCmd = (Command, Target, Value) => ({ Command, Target, Value });

test("XPATH-R7-1: 2回の prompt への条件は4通りの結果を全て列挙する", async () => {
  const code = uiCode([
    uiCmd("prompt", "好きな色は？", "ans0"),
    uiCmd("prompt", "好きな食べ物は？", "ans1"),
    uiCmd("if", '"${ans0}" == "y"', ""),
    uiCmd("echo", "A-yes", ""),
    uiCmd("endif", "", ""),
    uiCmd("if", '"${ans1}" == "y"', ""),
    uiCmd("echo", "B-yes", ""),
    uiCmd("endif", "", ""),
  ]);
  const r = await run("uivision", code);
  assert.equal(r.paths.length, 4);
  const outs = r.paths.map((p) => (p.outputs || []).map((o) => o.text).join("+")).sort();
  assert.deepEqual(outs, ["", "A-yes", "A-yes+B-yes", "B-yes"]);
  // 回答の未確定値は発生ごとに異なる id を持つ。
  const p = r.paths[0];
  assert.notEqual(p.vars.ans0.id, p.vars.ans1.id);
});

test("XPATH-R7-1: 予約回答（answerOnNextPrompt）は従来どおり優先され1回で消費される", async () => {
  const d = getDefinition("uivision");
  const model = structuredClone(d.model.defaults);
  const code = uiCode([
    uiCmd("answerOnNextPrompt", "予約値", ""),
    uiCmd("prompt", "q0", "a0"),
    uiCmd("prompt", "q1", "a1"),
  ]);
  const r = await d.simulate(code, model);
  assert.equal(r.paths[0].vars.a0, "予約値");
  assert.equal(typeof r.paths[0].vars.a1, "object"); // 2回目は未確定のまま捏造しない
});

test("XPATH-R7-1: prompt の手順説明に id 接尾辞が漏れない（N-01）", async () => {
  const code = uiCode([uiCmd("prompt", "名前は？", "ans"), uiCmd("echo", "${ans}", "")]);
  const r = await run("uivision", code);
  const texts = (r.paths[0].trace || []).map((t) => t.text).join("\n");
  assert.ok(texts.includes("実行時に決まる：プロンプトへの入力"), texts);
  assert.ok(!texts.includes("プロンプトへの入力-"), texts);
});

test("XPATH-R7-1是正後の C-01: UI.Vision のパス上限はちょうど2000", { timeout: 600000 }, async () => {
  const cmds = [];
  for (let i = 0; i < 11; i++) {
    cmds.push(uiCmd("prompt", `q${i}`, `ans${i}`));
    cmds.push(uiCmd("if", `"${"$"}{ans${i}}" == "y"`, ""));
    cmds.push(uiCmd("echo", `hit${i}`, ""));
    cmds.push(uiCmd("endif", "", ""));
  }
  const r = await run("uivision", uiCode(cmds), null, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

// ---------- C-01：未実測種別のパス上限2000 ----------
test("C-01: R のパス上限はちょうど2000", { timeout: 600000 }, async () => {
  const code = "z <- 0\n" + seq((i) => `if (readline("q${i}") == "y") { z <- 1 }`).join("\n") + "\nprint(z)";
  const r = await run("r", code, null, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

test("C-01: PowerShell のパス上限はちょうど2000", { timeout: 600000 }, async () => {
  const code = "$z = 0\n" + seq((i) => `$a${i} = Read-Host "q${i}"\nif ($a${i} -eq "y") { $z = 1 }`).join("\n") + "\nWrite-Output $z";
  const r = await run("powershell", code, null, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

test("C-01: C++ のパス上限はちょうど2000", { timeout: 600000 }, async () => {
  const code = "#include <iostream>\nint main() {\nint z = 0;\n" + seq((i) => `int a${i}; std::cin >> a${i}; if (a${i} > 0) { z = 1; }`).join("\n") + "\nstd::cout << z << std::endl;\nreturn 0;\n}";
  const r = await run("cpp", code, null, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

test("C-01: C# のパス上限はちょうど2000", { timeout: 600000 }, async () => {
  const code = "using System;\nclass Program {\nstatic void Main() {\nint z = 0;\n" + seq((i) => `if (Console.ReadLine() == "y") { z = 1; }`).join("\n") + "\nConsole.WriteLine(z);\n}\n}";
  const r = await run("csharp", code, null, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

test("C-01: C（高度・rand）のパス上限はちょうど2000", { timeout: 600000 }, async () => {
  applyCAdvanced(getDefinition("c"));
  const code = "#include <stdio.h>\n#include <stdlib.h>\nint main() {\nint z = 0;\n" + seq((i) => `int a${i} = rand(); if (a${i} > 1000000) { z = 1; }`).join("\n") + "\nprintf(\"%d\\n\", z);\nreturn 0;\n}";
  const r = await run("c", code, null, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

test("C-01: AutoHotkey のパス上限はちょうど2000", { timeout: 600000 }, async () => {
  const d = getDefinition("autohotkey");
  const code = "#Requires AutoHotkey v2.0\nz := 0\n" + seq((i) => `a${i} := InputBox("q${i}").Value\nif (a${i} = "y") {\n    z := 1\n}`).join("\n") + "\nMsgBox z";
  const r = await d.simulate(code, { ...structuredClone(d.model.defaults), event: null }, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

test("C-01: Power Automate（デスクトップ）のパス上限はちょうど2000", { timeout: 600000 }, async () => {
  const actions = [];
  for (let i = 0; i < 11; i++) {
    actions.push({ action: "Display input dialog", target: `A${i}`, value: `q${i}` });
    actions.push({ action: "If", condition: `%A${i}% == "y"` });
    actions.push({ action: "Display message", value: `hit${i}` });
    actions.push({ action: "End" });
  }
  const r = await run("powerautomate", JSON.stringify({ name: "cap", actions }), null, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

test("C-01: Power Apps のパス上限はちょうど2000（モデル未確定のコントロール）", { timeout: 600000 }, async () => {
  const d = getDefinition("powerapps");
  const model = structuredClone(d.model.defaults);
  let code = "Set(S, 0);\n";
  for (let i = 1; i <= 11; i++) {
    model.controls["Input" + i] = { Text: { kind: "unknown", source: "実行時に決まる入力", id: "input" + i }, Default: "" };
    code += `If(Value(Input${i}.Text) >= 3, Set(S, S + 1));\n`;
  }
  code += "Notify(Text(S))";
  const r = await d.simulate(code, model, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
});

test("C-01: 擬似言語のパス上限はちょうど2000で件数を明示する", { timeout: 600000 }, async () => {
  const code = "○整数型: f(" + seq((i) => `整数型: p${i}`).join(", ") + ")\n  整数型: z ← 0\n" + seq((i) => `  if (p${i} > 0)\n    z ← z + 1\n  endif`).join("\n") + "\n  return z";
  const r = await run("pseudo", code, null, LIFT);
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("2,000")), JSON.stringify(r.reasons));
});

// Python／ImageJ は列挙の時間予算（1200ms・ハードコード）が上限より先に
// 効く設計のため、本環境では件数でなく「上限以下＋告知つき打ち切り」を固定。
test("C-01: Python の列挙は2000を超えず、打ち切りは理由つきで告知される", { timeout: 600000 }, async () => {
  const code = "z = 0\n" + seq((i) => `if input("q${i}") == "y":\n    z = 1`).join("\n") + "\nprint(z)";
  const r = await run("python", code, null, LIFT);
  assert.ok(r.paths.length <= 2000, String(r.paths.length));
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).length > 0);
});

test("C-01: ImageJ の列挙は2000を超えず、打ち切りは理由つきで告知される", { timeout: 600000 }, async () => {
  const code = "z = 0;\n" + seq((i) => `if (getNumber("q${i}", 0) > 10) { z = 1; }`).join("\n") + "\nprint(z);";
  const r = await run("imagej", code);
  assert.ok(r.paths.length <= 2000, String(r.paths.length));
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).length > 0);
});

// WDL は決定的モデル（seed 固定）が設計であり、未確定値が存在しないため
// 分岐自体が発生しない（上限は構造的に到達不能）。決定性を固定する。
test("C-01対象外の確認: WDL は決定的モデルで常に1パス", async () => {
  const r = await run("powerautomatecloud", "if(greater(rand(1, 100), 50), 'big', 'small')");
  assert.equal(r.paths.length, 1);
  assert.equal(r.paths[0].groups[0].entries[0][1], "big"); // randSeed 42 → rand(1,100)=79
});

// ---------- ImageJ R6-1／R6-2 への別経路攻撃（第6試行で新規） ----------
const ij = (code) => run("imagej", code);

test("R6-1別経路: 到達しない呼び出しは for 0回・while(0)・三項dead側でも帰属しない", async () => {
  const cases = [
    'z = 0;\nfor (i = 0; i < 0; i++) { z = noSuchFunction(1); }\nprint(z);',
    'z = 0;\nwhile (0) { z = noSuchFunction(1); }\nprint(z);',
    'z = 0;\nfor (i = 0; i < 3; i++) { if (1 > 2) { z = noSuchFunction(1); } }\nprint(z);',
    'x = (1 > 2) ? noSuchFunction(1) : 42;\nprint(x);',
    'function f() { return 1; z = noSuchFunction(1); }\ny = f();\nprint(y);',
    'function f() { return noSuchFunction(1); }\ny = 3;\nif (1 > 2) { y = f(); }\nprint(y);',
    's = "abc";\nt = "x";\nif (1 > 2) { t = s.noSuchMethod(); }\nprint(t);',
    'c = "z";\nif (1 > 2) { c = charAt("abc", 0); }\nprint(c);',
  ];
  for (const code of cases) {
    const r = await ij(code);
    assert.equal(r.paths.length, 1, code);
    assert.equal(r.paths[0].error, undefined, code);
    assert.ok((r.paths[0].outputs || []).length > 0, code);
    assert.ok(!(r.paths[0].trace || []).some((t) => t.kind === "error"), code);
  }
  // 対照：実行される呼び出しは従来どおり止まる（do-while 本体は1回実行される。
  // || の右辺は ImageJ の実仕様どおり短絡されず評価される）。
  const dw = await ij('z = 0;\ndo { z = noSuchFunction(1); } while (0);\nprint(z);');
  assert.ok(dw.paths[0].error);
  const or = await ij('x = (2 > 1) || (noSuchFunction(1) > 0);\nprint(x);');
  assert.ok(or.paths[0].error);
});

test("R6-2別経路: 条件評価の停止が for 条件・do-while 条件でも重複しない", async () => {
  const vis = (r) => (r.paths || []).map((p) => JSON.stringify({ t: p.trace, o: p.outputs, g: p.groups }));
  const f = await ij('a = getNumber("a", 0);\nz = 0;\nfor (i = 0; a * a > 10; i++) { z = 1; if (i > 3) { break; } }\nprint(z);');
  assert.equal(new Set(vis(f)).size, f.paths.length);
  assert.equal(f.paths.length, 1);
  const dw = await ij('a = getNumber("a", 0);\ni = 0;\ndo { i = i + 1; } while (a * a > 10);\nprint(i);');
  assert.equal(dw.paths.length, 1);
  assert.ok(dw.paths[0].error);
  // 対照：実分岐の後に来る条件停止は、仮定の言明が違うため2パスのまま残る。
  const two = await ij('a = getNumber("a", 0);\nb = getNumber("b", 0);\ny = 0;\nif (a > 10) { y = 1; } else { y = 2; }\nif (b * b > 10) { y = 3; }\nprint(y);');
  assert.equal(two.paths.length, 2);
  assert.ok(two.paths.every((p) => p.error));
});

// ---------- 未確定条件バッテリー（新表面）：汎用文言への化けがない ----------
test("XPATH-1保持・新表面: AHK ??／??= と UI.Vision 複合条件で汎用文言が出ない", async () => {
  const d = getDefinition("autohotkey");
  const m = { ...structuredClone(d.model.defaults), event: null };
  const shapes = [
    '#Requires AutoHotkey v2.0\na := InputBox("a").Value\ny := (a ?? "") = "y" ? 1 : 2\nMsgBox y',
    '#Requires AutoHotkey v2.0\na := InputBox("a").Value\na ??= "d"\nif (a = "y") {\n    MsgBox "yes"\n} else {\n    MsgBox "no"\n}',
  ];
  for (const code of shapes) {
    const r = await d.simulate(code, structuredClone(m));
    const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
    assert.ok(!errs.some((e) => String(e.message).includes("予期しないエラー")), code);
  }
  const compound = uiCode([
    uiCmd("prompt", "q0", "a0"),
    uiCmd("prompt", "q1", "a1"),
    uiCmd("if", '"${a0}" == "y" && "${a1}" == "y"', ""),
    uiCmd("echo", "both", ""),
    uiCmd("else", "", ""),
    uiCmd("echo", "other", ""),
    uiCmd("endif", "", ""),
  ]);
  const r = await run("uivision", compound);
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
  assert.ok(!errs.some((e) => String(e.message).includes("予期しないエラー")));
  assert.equal(r.paths.length, 2); // both / other の2結果が列挙される
});
