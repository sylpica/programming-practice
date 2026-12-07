// 収束判定ラウンド第5試行 XPATH レーン（C群＋N-01）の回帰テスト。
// 欠陥 XPATH-R6-1（ImageJ 静的診断の虚偽帰属）：simStaticChecks の静的診断が
// 全実行の diags に混ざり、index.js が最初の err 診断をパスのエラーとして
// 採用していたため、到達しない分岐・兄弟パスで起きた問題が、完了したパス
// の実行エラーとして表示されていた（出力まで出ているパスにエラーが付き、
// エラーの手順まで追加される）。実行時診断（runtime／rt）だけをパスの
// エラーとするよう是正（engine 側の実行時停止3件＋構文診断2件に runtime
// フラグを付与し、index.js の選択を実行時診断に限定）。
// 欠陥 XPATH-R6-2（ImageJ 条件評価停止での同一パス重複）：条件式そのものの
// 評価で停止すると、仮定テープだけが違う実行が利用者から見て完全に同一の
// まま2本並んだ。simRunPaths の addPath で投影（手順・出力・最終状態・
// 実行時エラー）が完全に同一の実行を1本にまとめるよう是正。仮定の言明が
// 手順に現れる通常の分岐パスは従来どおり全部残る。
// あわせて XPATH-1 是正（PracticeError の contract.js 集約）の同一性、
// 全種別の到達しない分岐の対照、C-01（VBA 上限）、全テンプレートの
// 汎用文言不在・trace 行範囲を固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition, definitions, advancedOnlyDefinitions } from "../js/types/registry.js";
import { PracticeError as PEContract } from "../js/core/contract.js";
import { PracticeError as PEScript } from "../js/core/script.js";
import { refineCondition, } from "../js/core/conditions.js";
import { unknown } from "../js/core/contract.js";

const run = async (id, code, model, limits) => {
  const d = getDefinition(id);
  return d.simulate(code, structuredClone(model || d.model.defaults), limits);
};
const ij = (code) => run("imagej", code);

// ---------- XPATH-1 保持：PracticeError は単一クラス ----------
test("XPATH-1保持: PracticeError は contract.js の単一クラスで、refineCondition の throw も同一", () => {
  assert.equal(PEContract, PEScript);
  const a = unknown("入力a"), b = unknown("入力b");
  assert.throws(
    () => refineCondition({ kind: "unknown", op: ">", a: { kind: "unknown", op: "+", a, b }, b: 10 }, true, [{}]),
    (e) => e instanceof PEContract && e.category === "未対応",
  );
});

// ---------- XPATH-R6-1：静的診断が完了したパスへ帰属しない ----------
test("XPATH-R6-1: 確定false分岐の未定義呼び出しはエラーにならない", async () => {
  const r = await ij('y = 0;\nif (1 > 2) { z = noSuchFunction(1); y = 9; }\nprint(y);');
  assert.equal(r.paths.length, 1);
  assert.equal(r.paths[0].error, undefined);
  assert.deepEqual(r.paths[0].outputs.map((o) => o.text), ["0"]);
  assert.ok(!(r.paths[0].trace || []).some((t) => t.kind === "error"));
});

test("XPATH-R6-1: 分岐の片側だけの停止は、完了した兄弟パスへ漏れない", async () => {
  const r = await ij('a = getNumber("a", 0);\ny = 0;\nif (a > 10) { y = 1; z = noSuchFunction(y); } else { y = 2; }\nprint(y);');
  assert.equal(r.paths.length, 2);
  const stopped = r.paths.find((p) => p.error);
  const completed = r.paths.find((p) => !p.error);
  assert.ok(stopped && completed);
  assert.equal(stopped.error.message, "「noSuchFunction」は定義されていない関数です");
  assert.equal(completed.vars.y, "2");
  assert.deepEqual(completed.outputs.map((o) => o.text), ["2"]);
  assert.ok(!(completed.trace || []).some((t) => t.kind === "error"));
  // 逆側（else で停止）も対称。
  const r2 = await ij('a = getNumber("a", 0);\ny = 0;\nif (a > 10) { y = 1; } else { y = 2; z = noSuchFunction(y); }\nprint(y);');
  const stopped2 = r2.paths.find((p) => p.error);
  const completed2 = r2.paths.find((p) => !p.error);
  assert.ok(stopped2 && completed2);
  assert.equal(completed2.vars.y, "1");
  assert.deepEqual(completed2.outputs.map((o) => o.text), ["1"]);
});

test("XPATH-R6-1: 到達しない引数個数違いはエラーにならず、実行されれば従来どおり止まる", async () => {
  const dead = await ij('function f(a, b) { return a; }\ny = 0;\nif (1 > 2) { y = f(1); }\nprint(y);');
  assert.equal(dead.paths[0].error, undefined);
  const live = await ij('function f(a, b) { return a; }\ny = f(1);\nprint(y);');
  assert.equal(live.paths[0].error.message, "関数 f の引数の数が違います");
  const liveBuiltin = await ij('y = log(1, 2);\nprint(y);');
  assert.equal(liveBuiltin.paths[0].error.message, "log の引数の数が違います");
});

test("XPATH-R6-1: 実行される未定義呼び出し・構文エラー・制御の誤位置は従来どおり止まる", async () => {
  const straight = await ij('y = 1;\nz = noSuchFunction(y);\nprint(z);');
  assert.equal(straight.paths[0].error.message, "「noSuchFunction」は定義されていない関数です");
  const viaFunc = await ij('function f() { z = noSuchFunction(1); return z; }\ny = f();\nprint(y);');
  assert.equal(viaFunc.paths[0].error.message, "「noSuchFunction」は定義されていない関数です");
  const syntax = await ij('y = (1 + 2;\nprint(y);');
  assert.ok(syntax.paths[0].error);
  const ret = await ij('y = 1;\nreturn y;');
  assert.ok(ret.paths[0].error);
});

// ---------- XPATH-R6-2：条件評価の停止で同一パスが重複しない ----------
test("XPATH-R6-2: 未対応の条件比較は1パスだけが名指しで止まる", async () => {
  const r = await ij('a = getNumber("a", 0);\ny = 0;\nif (a * a > 10) { y = 1; } else { y = 2; }\nprint(y);');
  assert.equal(r.paths.length, 1);
  assert.equal(r.paths[0].error.message, "複数の未確定値・非線形式を組み合わせた比較は未対応です");
  const w = await ij('a = getNumber("a", 0);\ni = 0;\nwhile (a * a > 10) { i = i + 1; if (i > 3) { break; } }\nprint(i);');
  assert.equal(w.paths.length, 1);
  assert.ok(w.paths[0].error);
  const inCond = await ij('a = getNumber("a", 0);\ny = 0;\nif (noSuchFunction(a) > 1) { y = 1; } else { y = 2; }\nprint(y);');
  assert.equal(inCond.paths.length, 1);
  assert.equal(inCond.paths[0].error.message, "「noSuchFunction」は定義されていない関数です");
  // 対照：通常の分岐は仮定の言明が手順に現れるため2パスのまま。
  const fork = await ij('a = getNumber("a", 0);\ny = 0;\nif (a > 10) { y = 1; } else { y = 2; }\nprint(y);');
  assert.equal(fork.paths.length, 2);
  assert.deepEqual(fork.paths.map((p) => p.vars.y).sort(), ["1", "2"]);
});

// ---------- 同根の対照：他種別でも到達しない分岐はエラーにならない ----------
test("同根対照: 到達しない分岐の未定義呼び出しは他種別でもエラーにならない", async () => {
  const cases = [
    ["javascript", 'let y = 0; if (1 > 2) { y = noSuchFunction(1); } console.log(y);'],
    ["python", 'y = 0\nif 1 > 2:\n    y = no_such_function(1)\nprint(y)'],
    ["vba", 'y = 0\nIf 1 > 2 Then\n y = NoSuchFunction(1)\nEnd If\nDebug.Print y'],
    ["r", 'y <- 0\nif (1 > 2) { y <- noSuchFunction(1) }\nprint(y)'],
    ["powershell", '$y = 0\nif (1 -gt 2) { $y = NoSuchFunction 1 }\n$y'],
  ];
  for (const [id, code] of cases) {
    const r = await run(id, code);
    assert.ok(!(r.error), id);
    assert.ok((r.paths || []).every((p) => !p.error), id);
    assert.ok((r.paths || []).some((p) => (p.outputs || []).length > 0), id + "：出力まで到達すること");
  }
});

// ---------- C-01：VBA のパス上限もちょうど2000 ----------
test("C-01: VBA のパス上限はちょうど2000で告知つきに止まる", { timeout: 600000 }, async () => {
  const ifs = Array.from({ length: 11 }, (_, i) => `If InputBox("q${i}") = "a" Then\nx = ${i}\nEnd If`).join("\n");
  const r = await run("vba", "x = 0\n" + ifs, null, { operations: 100000000, milliseconds: 120000 });
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
  const vis = new Set(r.paths.map((p) => JSON.stringify({ t: p.trace, o: p.outputs, g: p.groups })));
  assert.equal(vis.size, 2000);
});

// ---------- 全テンプレート：汎用文言の不在と trace 行範囲 ----------
test("全テンプレート: 汎用文言が出ず、trace の行がソース範囲内に収まる", { timeout: 600000 }, async () => {
  for (const d of [...definitions, ...advancedOnlyDefinitions])
    for (const t of d.templates || []) {
      const code = String(t.code);
      const lineCount = code.split("\n").length;
      const r = await d.simulate(code, structuredClone(d.model.defaults));
      const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
      for (const e of errs)
        assert.ok(!String(e.message).includes("予期しないエラー"), `${d.id}/${t.id}: ${e.message}`);
      if (r.truncated) assert.ok((r.reasons || []).length > 0, `${d.id}/${t.id}: 打ち切りに理由がない`);
      for (const p of r.paths || [])
        for (const s of p.trace || [])
          if (typeof s.line === "number")
            assert.ok(s.line >= 1 && s.line <= lineCount, `${d.id}/${t.id}: line=${s.line} lines=${lineCount}`);
    }
});
