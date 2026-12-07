// CONV-R5-XPARSE（収束判定ラウンド第4試行・横断レーン：パーサ／敵対的入力）
// 接頭演算子の無言吸収ファミリーの回帰テスト。
//
// XPARSE-1（js/core/script.js 共有評価器）：パーサが接頭形として受け付ける
// * や & は、共有評価器の unary ケースでは実行できず、確定値の被演算子では
// 「未対応」で停止していた。ところが被演算子が実行時に決まる値だと未確定の
// 伝播が先に起き、不正な接頭演算子が未確定式へ無言で吸収されていた。
// XPARSE-2（Python）：単独位置の starred 式（x = *a／x = (*a)／return *a）と
// カンマの無い単独の星付き代入先（*a = ...）は CPython では SyntaxError
// だが、従来は被演算子の値をそのまま使って無言で受理していた。
// XPARSE-3（Python）：print(*input()) で * 展開の対象が未確定だと evalArgs が
// null を返し、print の出力行そのものが無言で消えていた。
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

// ------------------------------------------------------------- XPARSE-1
test("XPARSE-1 AutoHotkey: 未確定値への不正な接頭 * / & が未対応で停止する", async () => {
  for (const code of ["b := * MsgBox(7)", "b := & MsgBox(7)", "b := * 5"]) {
    const r = await run("autohotkey", code);
    assert.ok(errOf(r), `受理されてしまった: ${code}`);
    assert.match(errOf(r).message, /対応していません/);
  }
  // 正当な形は従来どおり動く
  const ok = await run("autohotkey", "x := 5\nMsgBox(x)");
  assert.equal(errOf(ok), null);
  assert.deepEqual(outs(ok), ["5"]);
  const neg = await run("autohotkey", "b := -5\nMsgBox(b)");
  assert.equal(errOf(neg), null);
  assert.deepEqual(outs(neg), ["-5"]);
});

test("XPARSE-1 R: 未確定値への接頭 * が未対応で停止する（確定値と同じ）", async () => {
  for (const code of ["x <- * readline()\nprint(x)", "x <- * 5\nprint(x)"]) {
    const r = await run("r", code);
    assert.ok(errOf(r), `受理されてしまった: ${code}`);
    assert.match(errOf(r).message, /\*/);
  }
});

test("XPARSE-1 PowerApps: 未確定値への接頭 * が未対応で停止する（確定値と同じ）", async () => {
  for (const code of ["Set(b, * Now());\nNotify(b)", "Set(b, * 5);\nNotify(b)"]) {
    const r = await run("powerapps", code);
    assert.ok(errOf(r), `受理されてしまった: ${code}`);
    assert.match(errOf(r).message, /\*/);
  }
});

test("XPARSE-1 共有評価器の正当な単項・横取り経路は壊れていない", async () => {
  const js = await run("javascript", "console.log(typeof 5);\nconsole.log(!true);");
  assert.equal(errOf(js), null);
  assert.deepEqual(outs(js), ["number", "false"]);
  // C++ の参照・アドレス取得は種類側の read が横取りする正当な経路
  const cpp = await run("cpp", "int v;\nstd::cin >> v;\nint y = * &v;\nstd::cout << y;");
  assert.equal(errOf(cpp), null);
  assert.equal(outs(cpp).length, 1);
  assert.match(outs(cpp)[0], /実行時に決まる/);
});

// ------------------------------------------------------------- XPARSE-2
test("XPARSE-2 Python: 単独位置の starred 式は SyntaxError で停止する", async () => {
  const bad = [
    "x = * [1, 2]\nprint(x)",
    "x = * input()\nprint(x)",
    "x = (*[1, 2])\nprint(x)",
    "def f():\n    return * [1, 2]\nprint(f())",
    "*a = [1, 2]\nprint(a)",
  ];
  for (const code of bad) {
    const r = await run("python", code);
    const e = errOf(r);
    assert.ok(e, `受理されてしまった: ${code}`);
    assert.match(e.message, /SyntaxError/);
  }
});

test("XPARSE-2 Python: 正当な starred 形は従来どおり動く", async () => {
  const cases = [
    ["a = [1]\nb = [2]\nx = *a, *b\nprint(x)", ["(1, 2)"]],
    ["x = (*[1, 2],)\nprint(x)", ["(1, 2)"]],
    ["print(* \"ab\")", ["a b"]],
    ["*a, = [1, 2]\nprint(a)", ["[1, 2]"]],
    ["a, *b = [1, 2, 3]\nprint(b)", ["[2, 3]"]],
    ["x = [* [1, 2], 3]\nprint(x)", ["[1, 2, 3]"]],
  ];
  for (const [code, expected] of cases) {
    const r = await run("python", code);
    assert.equal(errOf(r), null, `正当な形が止まった: ${code} -> ${errOf(r)?.message}`);
    assert.deepEqual(outs(r), expected, code);
  }
});

// ------------------------------------------------------------- XPARSE-3
test("XPARSE-3 Python: print(*未確定) でも出力行が消えない", async () => {
  const r = await run("python", "print(* input())");
  assert.equal(errOf(r), null);
  assert.equal(outs(r).length, 1);
  assert.match(outs(r)[0], /実行時に決まる/);
  // 比較対照：通常の未確定引数も従来どおり記述子行を出す
  const plain = await run("python", "print(input())");
  assert.equal(outs(plain).length, 1);
  assert.match(outs(plain)[0], /実行時に決まる/);
});
