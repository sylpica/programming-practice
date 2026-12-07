// B55-CSHARP（修正バッチ55・パーサ／Cファミリ系レーン）
// XPARSE-R12-02／CFAM-CS-R12-01 への是正の回帰テスト。
// 正は実 Roslyn csc 8.0.428（参照アセンブリ付き）／C# 仕様：
// - unchecked 文脈では定数式の算術オーバーフローもビット幅で
//   折り返す。checked 文脈と既定文脈の定数式は CS0220 相当で停止。
// - 未確定レシーバへのメソッド呼び出しの同一性は、引数の内容で
//   決まる。同一内容の繰り返しは配列の要素数によらず相関し
//   （[0,3] のパス集合）、異なる引数は独立（[0,1,2,3]）。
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

// ---- XPARSE-R12-02：unchecked 文脈の定数式オーバーフロー ----
test("R12-02: unchecked 式の定数オーバーフローは折り返す", async () => {
  await ok("csharp", `int x = unchecked(2147483647 + 1); Console.WriteLine(x);`, ["-2147483648"]);
  await ok("csharp", `int x = unchecked(100000 * 100000); Console.WriteLine(x);`, ["1410065408"]);
  await ok("csharp", `int x = unchecked(-2147483647 - 2); Console.WriteLine(x);`, ["2147483647"]);
  // int の折り返し後に long へ広がる（実 csc どおり）
  await ok("csharp", `long x = unchecked(2147483647 + 1); Console.WriteLine(x);`, ["-2147483648"]);
});
test("R12-02: unchecked ブロックの定数オーバーフローは折り返す", async () => {
  await ok("csharp", `int x; unchecked { x = 2147483647 + 1; } Console.WriteLine(x);`, ["-2147483648"]);
  await ok("csharp", `int x; unchecked { x = 100000 * 100000; } Console.WriteLine(x);`, ["1410065408"]);
});
test("R12-02: checked 文脈と既定文脈の定数オーバーフローは従来どおり停止", async () => {
  await ng("csharp", `int x = checked(2147483647 + 1); Console.WriteLine(x);`, "整数のオーバーフロー");
  await ng("csharp", `int x = 2147483647 + 1; Console.WriteLine(x);`, "整数のオーバーフロー");
  await ng("csharp", `int x; checked { x = 2147483647 + 1; } Console.WriteLine(x);`, "整数のオーバーフロー");
  // unchecked の外側にあっても内側の checked 定数式は停止（実 csc どおり）
  await ng("csharp", `int x = unchecked(checked(2147483647 + 1)); Console.WriteLine(x);`, "整数のオーバーフロー");
});
test("R12-02: 非定数形の unchecked は従来どおり折り返す", async () => {
  await ok("csharp", `int n = 2147483647; int x = unchecked(n + 1); Console.WriteLine(x);`, ["-2147483648"]);
});

// ---- CFAM-CS-R12-01：配列引数の同一性（要素数境界の廃止） ----
const idxCode = (n, varySecond) => {
  const elems = (shift) =>
    Array.from({ length: n }, (_, i) => `'${String.fromCharCode(97 + ((i + shift) % 26))}'`).join(",");
  return (
    `string s = Console.ReadLine(); int z = 0; ` +
    `if (s.IndexOfAny(new char[]{${elems(0)}}) >= 0) z += 1; ` +
    `if (s.IndexOfAny(new char[]{${elems(varySecond ? 1 : 0)}}) >= 0) z += 2; ` +
    `Console.WriteLine(z);`
  );
};
const pathSet = async (code) => {
  const r = await run("csharp", code);
  assert.equal(errOf(r), null, `${code.slice(0, 60)} => ${errOf(r)?.message}`);
  return [...outs(r)].sort();
};
test("CFAM-CS-R12-01: 同一配列引数の繰り返しは要素数によらず相関する", async () => {
  // 相関が保たれれば到達可能な z は 0 と 3 のみ
  for (const n of [2, 100, 101, 250])
    assert.deepEqual(await pathSet(idxCode(n, false)), ["0", "3"], `n=${n}`);
});
test("CFAM-CS-R12-01: 異なる配列引数は要素数によらず独立", async () => {
  // 独立なら z は 0,1,2,3 の全てが到達可能
  for (const n of [2, 100, 101, 250])
    assert.deepEqual(await pathSet(idxCode(n, true)), ["0", "1", "2", "3"], `n=${n}`);
});
