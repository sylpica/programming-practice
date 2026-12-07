import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ72 G-04 レーンの回帰テスト
// （第28試行 conv-r29 の G-04 状態系列ファズ所見 G04-R29-01〜04 への是正の固定）。
//   G04-R29-01（P3）：Python set.pop() 後に候補要素へ触れると、その後の
//     remove(不在要素) が虚偽の成功になっていた。候補接触で集合全体が
//     未確定化（poison）される際も候補集合の記録（__popTaint）を残し、
//     候補でも追加要素でもない要素の remove は決定的に不在として
//     実 CPython どおり KeyError にする。
//   G04-R29-02（P3）：pop()→候補 update 後の clear() が確定性を回復
//     しなかった。__popTaint 保持集合の clear は未確定化を取り消して
//     空集合として確定させる。
//   G04-R29-03（P2）：C# List の foreach 中の Add 等に版数検査がなく、
//     追加要素を反復し続けていた。実 .NET の列挙子の版数照合を、
//     構造変更での版数更新＋列挙要素列のガードで再現する。
//   G04-R29-04（P2）：C# Dictionary の foreach 中の新規キー追加でも
//     版数検査がなかった。dictPut の新規キー分岐でのみ版数を上げ、
//     既存キー上書き・Remove では上げない（実 .NET 8 の実走どおり）。
// 期待値は実 CPython 3.12.3／実 .NET SDK 8.0.428 の実走値に基づく
// （オラクル実測：List 添字代入も版数が上がる、最終要素での Add は
// 終了時の MoveNext で例外、Add 直後の break は例外なし、Dictionary
// Remove は例外なし、をいずれも実走で確認して固定した）。

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
    const merged = mergeCatalog(d, loaded);
    if (loaded.engineModule?.applyAdvancedEngine) loaded.engineModule.applyAdvancedEngine(d, merged);
    activated.add(id);
  }
  return d;
}

const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
  .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));

/* ---------------- Python ヘルパー ---------------- */
const py = await ready("python");
const outPy = async (code) => {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const UNK_VAL = "実行時に決まる：値";

/* ---------------- C# ヘルパー ---------------- */
const csDef = await ready("csharp");
const csWrap = (body) => `using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
const runCs = async (body) => {
  const r = await csDef.simulate(csWrap(body), structuredClone(csDef.model.defaults));
  assert.equal(r.paths.length, 1, body);
  return { out: r.paths[0].outputs.map((o) => o.text), errs: errors(r) };
};
const outCs = async (body) => {
  const { out, errs } = await runCs(body);
  assert.deepEqual(errs, [], body);
  return out;
};
const errCs = async (body, pattern) => {
  const { errs } = await runCs(body);
  assert.ok(errs.some((e) => pattern.test(e)), `${body} -> ${JSON.stringify(errs)} (expected ${pattern})`);
};

/* ============ G04-R29-01：候補接触後の remove(不在要素) ============ */

test("G04-R29-01: pop 後に候補要素へ触れても remove(不在要素) は KeyError", async () => {
  // 監査の最小再現そのもの（実 CPython 'KeyError9'、是正前アプリ 'removed9'）
  const probe = (contact) => `s = {1, 2, 3}\nv = s.pop()\n${contact}\ntry:\n    s.remove(9)\n    print('removed9')\nexcept KeyError:\n    print('KeyError9')`;
  // 接触の形は add／discard／update のいずれでも同じ
  assert.equal(await outPy(probe("s.add(3)")), "KeyError9");
  assert.equal(await outPy(probe("s.discard(2)")), "KeyError9");
  assert.equal(await outPy(probe("s.update([3])")), "KeyError9");
  // remove 接触形はバッチ78 G04FIX ピン追随：候補への remove 自体が pop の
  // 選択に分岐依存（実 CPython 3.12.3 の分岐列挙＝{成功, KeyError}、宣言
  // モデル UC-PYENGINE-R23-01、バッチ78 G05-F3-04 是正）ため、成功パスでは
  // 後続の remove(9) が KeyError になり、失敗パスでは接触自体が未捕捉の
  // KeyError で止まる、の2パスで固定する（9 の不在確定は両パスで不変）。
  const codeRm = probe("s.remove(2)");
  const rRm = await py.simulate(codeRm, structuredClone(py.model.defaults));
  assert.equal(rRm.paths.length, 2, codeRm);
  assert.deepEqual(
    rRm.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort(),
    ["", "KeyError9"],
  );
  const rmErrs = rRm.paths.map((p) => p.error).filter(Boolean);
  assert.equal(rmErrs.length, 1, codeRm);
  assert.match(String(rmErrs[0].message || rmErrs[0]), /KeyError/);
});

test("G04-R29-01: 接触後に追加した要素の台帳が効き、候補への remove は従来どおり確定しない", async () => {
  // 候補接触後に具体的に追加した 7 は決定的に存在するため remove は成功し、
  // その後も 9 の remove は KeyError のまま（台帳が候補判定を壊さない）
  assert.equal(
    await outPy("s = {1, 2, 3}\nv = s.pop()\ns.add(3)\ns.add(7)\ns.remove(7)\ntry:\n    s.remove(9)\n    print('removed9')\nexcept KeyError:\n    print('KeyError9')\nprint('done')"),
    "KeyError9\ndone",
  );
  // 候補要素への remove は成否が確定しない。バッチ78 G04FIX ピン追随：
  // バッチ71の単一パス固定から、実 CPython 3.12.3 の分岐列挙
  // （pop=2 の分岐でのみ KeyError、宣言モデル UC-PYENGINE-R23-01、
  // バッチ78 G05-F3-04 是正）に基づく2パスの列挙形へ固定し直す。
  const codeCand = "s = {1, 2, 3}\nv = s.pop()\ns.add(3)\ntry:\n    s.remove(2)\n    print('removed', len(s))\nexcept KeyError:\n    print('KeyError')";
  const rCand = await py.simulate(codeCand, structuredClone(py.model.defaults));
  assert.deepEqual(errors(rCand), [], codeCand);
  assert.equal(rCand.paths.length, 2, codeCand);
  assert.deepEqual(
    rCand.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort(),
    ["KeyError", `removed ${UNK_VAL}`],
  );
  // 候補接触後の len は未確定のまま（バッチ71 M1 の固定を回帰させない）
  assert.equal(await outPy("s = {1, 2, 3}\nv = s.pop()\ns.add(3)\nprint(len(s))"), UNK_VAL);
});

/* ============ G04-R29-02：候補接触後の clear() の確定性回復 ============ */

test("G04-R29-02: pop→候補 update 後の clear() で確定性が回復する", async () => {
  // 監査の最小再現そのもの（実 CPython 0／[]、是正前アプリは両方とも未確定表示）
  assert.equal(
    await outPy("s = {1, 2, 3}\nv = s.pop()\ns.update([3, 3])\ns.clear()\nprint(len(s))\nprint(sorted(s))"),
    "0\n[]",
  );
  // add 接触形でも同じく回復し、clear 後は通常の集合として具体的に使える
  assert.equal(
    await outPy("s = {1, 2, 3}\nv = s.pop()\ns.add(3)\ns.clear()\ns.add(5)\nprint(len(s))\nprint(5 in s)"),
    "1\nTrue",
  );
  // 対照：接触を挟まない pop 直後の clear は従来どおり確定（回帰なし）
  assert.equal(await outPy("s = {1, 2, 3}\nv = s.pop()\ns.clear()\nprint(len(s))"), "0");
});

/* ============ G04-R29-03：C# List の foreach 中の構造変更 ============ */

test("G04-R29-03: foreach 中の List.Add は次の反復で InvalidOperationException", async () => {
  // 監査の最小再現そのもの（実 .NET "ITER 1" の後に InvalidOperationException）
  const body = `List<int> xs = new List<int> { 1, 2, 3 }; foreach (int x in xs) { xs.Add(9); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + xs.Count);`;
  const { out, errs } = await runCs(body);
  assert.deepEqual(out, ["ITER 1"], body);
  assert.ok(errs.some((e) => /InvalidOperationException/.test(e)), JSON.stringify(errs));
});

test("G04-R29-03: Remove／Clear／添字代入／最終要素での Add も実 .NET どおり版数検査される", async () => {
  // Remove（実走：ITER 1, ITER 2 の後に例外）
  const rem = `List<int> xs = new List<int> { 1, 2, 3 }; foreach (int x in xs) { if (x == 2) xs.Remove(2); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`;
  const remR = await runCs(rem);
  assert.deepEqual(remR.out, ["ITER 1", "ITER 2"], rem);
  assert.ok(remR.errs.some((e) => /InvalidOperationException/.test(e)), JSON.stringify(remR.errs));
  // Clear（実走：ITER 1 の後に例外）
  const clr = `List<int> xs = new List<int> { 1, 2, 3 }; foreach (int x in xs) { xs.Clear(); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`;
  const clrR = await runCs(clr);
  assert.deepEqual(clrR.out, ["ITER 1"], clr);
  assert.ok(clrR.errs.some((e) => /InvalidOperationException/.test(e)), JSON.stringify(clrR.errs));
  // 添字代入も実 .NET では版数が上がる（実走：ITER 1 の後に例外）
  const idx = `List<int> xs = new List<int> { 1, 2, 3 }; foreach (int x in xs) { if (x == 1) xs[0] = 99; Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`;
  const idxR = await runCs(idx);
  assert.deepEqual(idxR.out, ["ITER 1"], idx);
  assert.ok(idxR.errs.some((e) => /InvalidOperationException/.test(e)), JSON.stringify(idxR.errs));
  // 最終要素での Add は、ループ終了時の MoveNext で例外になる（実走どおり）
  const last = `List<int> xs = new List<int> { 1, 2, 3 }; foreach (int x in xs) { if (x == 3) xs.Add(9); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`;
  const lastR = await runCs(last);
  assert.deepEqual(lastR.out, ["ITER 1", "ITER 2", "ITER 3"], last);
  assert.ok(lastR.errs.some((e) => /InvalidOperationException/.test(e)), JSON.stringify(lastR.errs));
});

test("G04-R29-03 対照: 変更直後の break と別コレクションへの変更は例外にならない", async () => {
  // 実走：Add の直後に break すると MoveNext が呼ばれず例外にならない
  assert.deepEqual(
    await outCs(`List<int> xs = new List<int> { 1, 2, 3 }; foreach (int x in xs) { xs.Add(9); break; } Console.WriteLine("DONE-break");`),
    ["DONE-break"],
  );
  // 列挙対象でない別のリストへの Add は無関係
  assert.deepEqual(
    await outCs(`List<int> a = new List<int> { 1, 2 }; List<int> b = new List<int> { 7 }; foreach (int x in a) { b.Add(8); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + b.Count);`),
    ["ITER 1", "ITER 2", "DONE 3"],
  );
  // 変更のない通常の foreach は従来どおり
  assert.deepEqual(
    await outCs(`List<int> xs = new List<int> { 1, 2, 3 }; foreach (int x in xs) { Console.WriteLine("ITER " + x); } Console.WriteLine("DONE " + xs.Count);`),
    ["ITER 1", "ITER 2", "ITER 3", "DONE 3"],
  );
});

/* ============ G04-R29-04：C# Dictionary の foreach 中の構造変更 ============ */

test("G04-R29-04: foreach 中の新規キー追加は次の反復で InvalidOperationException", async () => {
  // 監査の最小再現そのもの（実 .NET "ITER a" の後に InvalidOperationException、
  // 是正前アプリは "ITER a"／"ITER b"／"DONE 3" と正常完了していた）
  const body = `Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; foreach (var kv in d) { d["c"] = 3; Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE " + d.Count);`;
  const { out, errs } = await runCs(body);
  assert.deepEqual(out, ["ITER a"], body);
  assert.ok(errs.some((e) => /InvalidOperationException/.test(e)), JSON.stringify(errs));
  // Add メソッド経由の新規キー追加も同じ
  const addBody = `Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; foreach (var kv in d) { d.Add("c", 3); Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE");`;
  const addR = await runCs(addBody);
  assert.deepEqual(addR.out, ["ITER a"], addBody);
  assert.ok(addR.errs.some((e) => /InvalidOperationException/.test(e)), JSON.stringify(addR.errs));
});

test("G04-R29-04 対照: 既存キーの上書きと Remove は実 .NET どおり例外にならない", async () => {
  // 既存キーへの値上書き（実走：ITER a／ITER b／DONE 99、例外なし）
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; foreach (var kv in d) { d["a"] = 99; Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE " + d["a"]);`),
    ["ITER a", "ITER b", "DONE 99"],
  );
  // Remove は .NET 8 では版数を上げない（実走：ITER a／ITER b／DONE、例外なし）
  assert.deepEqual(
    await outCs(`Dictionary<string, int> d = new Dictionary<string, int>(); d["a"] = 1; d["b"] = 2; foreach (var kv in d) { d.Remove("a"); Console.WriteLine("ITER " + kv.Key); } Console.WriteLine("DONE-drem");`),
    ["ITER a", "ITER b", "DONE-drem"],
  );
});

test("G04-R29-03/04 隣接: HashSet の foreach 中の Add も実 .NET どおり例外になる", async () => {
  const body = `HashSet<int> s = new HashSet<int> { 1, 2, 3 }; foreach (int x in s) { s.Add(9); Console.WriteLine("ITER " + x); } Console.WriteLine("DONE");`;
  const { out, errs } = await runCs(body);
  assert.deepEqual(out, ["ITER 1"], body);
  assert.ok(errs.some((e) => /InvalidOperationException/.test(e)), JSON.stringify(errs));
});
