// B60-XPATH（修正バッチ60・XPATHレーン）
// 第17試行 XPATH-R17-01／02 への是正の回帰テスト。
// R17-01：部分文字列長さ導出の隣接経路（変数格納・Concat 基底・
// 入れ子・連結被演算子）への一般化。R17-02：正準形統一の Join／
// StringBuilder.ToString() への拡張。期待パス集合は論理同値性から
// 独立に導いた（証拠 XPATH.md §1 の実測表に対応）。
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
const LIFT = { operations: 100000000, milliseconds: 120000 };
async function run(id, code, modelExtra) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  if (modelExtra) modelExtra(model);
  return d.simulate(code, model, LIFT);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));

const CS = "using System;\nusing System.Collections.Generic;\nusing System.Text;\nusing System.Linq;\nclass P { static void Main() {\n";
const CSE = "\n} }";
// 相関プローブ：条件A（外側）と条件B（内側）の真偽の組合せを
// A1（両真）／A2（Aのみ）／B1（Bのみ）／B2（両偽）で出力する。
const corr = (pre, condA, condB) => CS + "string u = Console.ReadLine();\n" + pre +
  `if (${condA}) { if (${condB}) Console.WriteLine("A1"); else Console.WriteLine("A2"); } else { if (${condB}) Console.WriteLine("B1"); else Console.WriteLine("B2"); }` + CSE;
const corrTest = (name, pre, condA, condB, expected) =>
  test(name, async () => {
    const r = await run("csharp", corr(pre, condA, condB));
    assert.equal(errOf(r), null, errOf(r)?.message);
    assert.deepEqual(outs(r).sort(), expected);
  });

// ---------- XPATH-R17-01(a)：変数へ格納した Substring 結果 ----------
corrTest("R17-01(a) C#: 宣言で格納した u.Substring(1) の Length が u.Length と相関する",
  "string d = u.Substring(1);\n", "u.Length == 3", "d.Length == 2", ["A1", "B2"]);
corrTest("R17-01(a) C#: 代入で格納した形も相関する",
  "string d = \"\";\nd = u.Substring(1);\n", "u.Length == 3", "d.Length == 2", ["A1", "B2"]);
corrTest("R17-01(a) C#: 明示キャスト (string) を挟んでも相関する",
  "string d = (string)u.Substring(1);\n", "u.Length == 3", "d.Length == 2", ["A1", "B2"]);
corrTest("R17-01(a) C#: 格納した Concat 基底の Substring も相関する",
  "string d = (u + \"ab\").Substring(2);\n", "u.Length == 1", "d.Length == 1", ["A1", "B2"]);

// ---------- XPATH-R17-01(b)(c)：Concat／Join 基底の Substring ----------
corrTest("R17-01(c) C#: string.Concat(u, \"ab\") を基底とする Substring の Length が相関する",
  "", "u.Length == 1", "string.Concat(u, \"ab\").Substring(2).Length == 1", ["A1", "B2"]);
corrTest("R17-01(c) C#: String.Concat（CLR名形）でも相関する",
  "", "u.Length == 1", "String.Concat(u, \"ab\").Substring(2).Length == 1", ["A1", "B2"]);
corrTest("R17-01(c) C#: Join 結果を基底とする Substring の Length が相関する",
  "", "u.Length == 1", "string.Join(\"-\", u, \"ab\").Substring(4).Length == 1", ["A2", "B1", "B2"]);

// ---------- XPATH-R17-01(d)：入れ子 Substring ----------
corrTest("R17-01(d) C#: u.Substring(1).Substring(0).Length が u.Length と相関する",
  "", "u.Length == 3", "u.Substring(1).Substring(0).Length == 2", ["A1", "B2"]);
corrTest("R17-01(d) C#: Concat 基底の入れ子 Substring も相関する",
  "", "u.Length == 1", "(u + \"ab\").Substring(2).Substring(0).Length == 1", ["A1", "B2"]);
corrTest("R17-01(d) C#: 3段の入れ子でも相関する",
  "", "u.Length == 4", "u.Substring(1).Substring(1).Substring(0).Length == 2", ["A1", "B2"]);
corrTest("R17-01(d) C#: 入れ子を変数へ格納しても相関する",
  "string d = u.Substring(1).Substring(0);\n", "u.Length == 3", "d.Length == 2", ["A1", "B2"]);

// ---------- XPATH-R17-01(e)：連結の被演算子になった Substring ----------
corrTest("R17-01(e) C#: (\"x\" + u.Substring(0)).Length が u.Length と相関する",
  "", "u.Length == 1", "(\"x\" + u.Substring(0)).Length == 2", ["A1", "B2"]);
corrTest("R17-01(e) C#: (u.Substring(0) + \"x\").Length が u.Length と相関する",
  "", "u.Length == 1", "(u.Substring(0) + \"x\").Length == 2", ["A1", "B2"]);
corrTest("R17-01(e) C#: 開始位置つき (\"x\" + u.Substring(1)).Length も相関する",
  "", "u.Length == 3", "(\"x\" + u.Substring(1)).Length == 3", ["A1", "B2"]);
corrTest("R17-01(e) C#: 入れ子被演算子 (\"x\" + u.Substring(1).Substring(0)).Length も相関する",
  "", "u.Length == 3", "(\"x\" + u.Substring(1).Substring(0)).Length == 3", ["A1", "B2"]);
test("R17-01(e) C#: 固定長部品だけの連結 (\"x\" + u.Substring(0, 2)).Length は 3 で確定する", async () => {
  const r = await run("csharp", CS + "string u = Console.ReadLine();\n" +
    "if ((\"x\" + u.Substring(0, 2)).Length == 3) Console.WriteLine(\"T\"); else Console.WriteLine(\"F\");" + CSE);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});

// ---------- 隣接経路：ToString() 基底・検証の到達 ----------
corrTest("R17-01 隣接 C#: StringBuilder.ToString() を基底とする Substring の Length が相関する",
  "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append(\"ab\");\n",
  "u.Length == 1", "sb.ToString().Substring(2).Length == 1", ["A1", "B2"]);
test("R17-01 隣接 C#: Concat 基底の Substring でも負の開始位置は範囲エラーで止まる", async () => {
  const r = await run("csharp", CS + "string u = Console.ReadLine();\n" +
    "Console.WriteLine(string.Concat(u, \"ab\").Substring(-1));" + CSE);
  assert.ok(errOf(r), "受理されてしまった");
  assert.ok((errOf(r).message || "").includes("範囲外"), errOf(r).message);
});

// ---------- 確立ピンの維持 ----------
test("R17-01 ピン R15-06：未確定2つの連結 (u + v).Length は独立列挙のまま（UC-XPATH-R16-01 保持）", async () => {
  const r = await run("csharp", CS + "string u = Console.ReadLine();\nstring v = Console.ReadLine();\n" +
    "if (u.Length == 1) { if ((u + v).Length == 2) Console.WriteLine(\"A1\"); else Console.WriteLine(\"A2\"); } else { if ((u + v).Length == 2) Console.WriteLine(\"B1\"); else Console.WriteLine(\"B2\"); }" + CSE);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r).sort(), ["A1", "A2", "B1", "B2"]);
});
test("R17-01 ピン：独立した2基底の同形条件は虚偽相関しない", async () => {
  const r = await run("csharp", CS + "string u = Console.ReadLine();\nstring v = Console.ReadLine();\n" +
    "if (u.Length == 1) { if (v.Substring(1).Length == 1) Console.WriteLine(\"A1\"); else Console.WriteLine(\"A2\"); } else { if (v.Substring(1).Length == 1) Console.WriteLine(\"B1\"); else Console.WriteLine(\"B2\"); }" + CSE);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r).sort(), ["A1", "A2", "B1", "B2"]);
});

// ---------- XPATH-R17-02(a)：string.Join の正準形 ----------
corrTest("R17-02(a) C#: string.Join(\"-\", u, \"ab\").Length が u.Length と相関する",
  "", "u.Length == 1", "string.Join(\"-\", u, \"ab\").Length == 4", ["A1", "B2"]);
corrTest("R17-02(a) C#: string.Join(\"\", u, \"ab\").Length が u.Length と相関する",
  "", "u.Length == 1", "string.Join(\"\", u, \"ab\").Length == 3", ["A1", "B2"]);
corrTest("R17-02(a) C#: 配列形 Join の Length も相関する",
  "", "u.Length == 1", "string.Join(\"-\", new string[]{u, \"ab\"}).Length == 4", ["A1", "B2"]);
corrTest("R17-02(a) C#: 3部品 Join の Length も相関する",
  "", "u.Length == 1", "string.Join(\"-\", u, \"ab\", \"c\").Length == 6", ["A1", "B2"]);
corrTest("R17-02(a) C#: 開始位置・個数つき Join の Length も相関する",
  "", "u.Length == 1", "string.Join(\"-\", new string[]{u, \"ab\", \"c\"}, 0, 2).Length == 4", ["A1", "B2"]);
test("R17-02(a) C#: Join(\"\", u, \"ab\") は Concat／+ と同一値として等号が成立する", async () => {
  const r1 = await run("csharp", CS + "string u = Console.ReadLine();\n" +
    "if (string.Join(\"\", u, \"ab\") == string.Concat(u, \"ab\")) Console.WriteLine(\"T\"); else Console.WriteLine(\"F\");" + CSE);
  assert.equal(errOf(r1), null, errOf(r1)?.message);
  assert.deepEqual(outs(r1), ["T"]);
  const r2 = await run("csharp", CS + "string u = Console.ReadLine();\n" +
    "if (string.Join(\"\", u, \"ab\") == (u + \"ab\")) Console.WriteLine(\"T\"); else Console.WriteLine(\"F\");" + CSE);
  assert.equal(errOf(r2), null, errOf(r2)?.message);
  assert.deepEqual(outs(r2), ["T"]);
});
test("R17-02(a) C#: 区切りが未確定の Join は従来どおり不透明（捏造しない）", async () => {
  const r = await run("csharp", CS + "string u = Console.ReadLine();\nstring w = Console.ReadLine();\n" +
    "if (u.Length == 1) { if (string.Join(w, u, \"ab\").Length == 4) Console.WriteLine(\"A1\"); else Console.WriteLine(\"A2\"); } else { if (string.Join(w, u, \"ab\").Length == 4) Console.WriteLine(\"B1\"); else Console.WriteLine(\"B2\"); }" + CSE);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r).sort(), ["A1", "A2", "B1", "B2"]);
});

// ---------- XPATH-R17-02(b)：StringBuilder.ToString() の正準形 ----------
const sbProg = (setup, cond) => CS + "string u = Console.ReadLine();\n" + setup +
  `if (${cond}) Console.WriteLine("T"); else Console.WriteLine("F");` + CSE;
test("R17-02(b) C#: sb.ToString() == string.Concat(u, \"ab\") が単一パスで成立する", async () => {
  const r = await run("csharp", sbProg(
    "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append(\"ab\");\n",
    "sb.ToString() == string.Concat(u, \"ab\")"));
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
test("R17-02(b) C#: sb.ToString() == (u + \"ab\") が単一パスで成立する", async () => {
  const r = await run("csharp", sbProg(
    "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append(\"ab\");\n",
    "sb.ToString() == (u + \"ab\")"));
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
test("R17-02(b) C#: sb.ToString().Length が u.Length と相関する", async () => {
  const r = await run("csharp", CS + "string u = Console.ReadLine();\n" +
    "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append(\"ab\");\n" +
    "if (u.Length == 1) { if (sb.ToString().Length == 3) Console.WriteLine(\"A1\"); else Console.WriteLine(\"A2\"); } else { if (sb.ToString().Length == 3) Console.WriteLine(\"B1\"); else Console.WriteLine(\"B2\"); }" + CSE);
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r).sort(), ["A1", "B2"]);
});
test("R17-02(b) C#: 接頭辞つき構築（new StringBuilder(\"x\")）でも正準形が一致する", async () => {
  const r = await run("csharp", sbProg(
    "StringBuilder sb = new StringBuilder(\"x\"); sb.Append(u); sb.Append(\"ab\");\n",
    "sb.ToString() == (\"x\" + u + \"ab\")"));
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
test("R17-02(b) C#: 未確定文字列で構築した StringBuilder でも正準形が一致する", async () => {
  const r = await run("csharp", sbProg(
    "StringBuilder sb = new StringBuilder(u); sb.Append(\"ab\");\n",
    "sb.ToString() == (u + \"ab\")"));
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
test("R17-02(b) C#: 内容が異なる比較は + 形と同じ扱い（虚偽相関せず名指し停止）", async () => {
  // (u + "ab") == (u + "ac") も同じ停止になることを対照として確認し、
  // SB 形が + 形と同一の扱い（正準形の統一）であることを固定する。
  const base = await run("csharp", CS + "string u = Console.ReadLine();\n" +
    "if ((u + \"ab\") == (u + \"ac\")) Console.WriteLine(\"T\"); else Console.WriteLine(\"F\");" + CSE);
  assert.ok(errOf(base), "対照（+ 形）が受理されてしまった");
  const r = await run("csharp", sbProg(
    "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append(\"ab\");\n",
    "sb.ToString() == (u + \"ac\")"));
  assert.ok(errOf(r), "受理されてしまった");
  assert.equal(errOf(r).message, errOf(base).message);
});
test("R17-02(b) C#: sb.ToString() != (u + \"ab\") は単一パスで偽になる", async () => {
  const r = await run("csharp", sbProg(
    "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append(\"ab\");\n",
    "sb.ToString() != (u + \"ab\")"));
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["F"]);
});
test("R17-02(b) C#: Clear 後の ToString() は空文字列として確定する", async () => {
  const r = await run("csharp", sbProg(
    "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Clear();\n",
    "sb.ToString() == \"\""));
  assert.equal(errOf(r), null, errOf(r)?.message);
  assert.deepEqual(outs(r), ["T"]);
});
corrTest("R17-01 隣接 C#: sb.Append(u.Substring(1)) 後の sb.Length が u.Length と相関する",
  "StringBuilder sb = new StringBuilder(); sb.Append(u.Substring(1));\n",
  "u.Length == 3", "sb.Length == 2", ["A1", "B2"]);
corrTest("R17-01 隣接 C#: new StringBuilder(u.Substring(1)) の Length が u.Length と相関する",
  "StringBuilder sb = new StringBuilder(u.Substring(1));\n",
  "u.Length == 3", "sb.Length == 2", ["A1", "B2"]);
corrTest("R17-01 隣接 C#: 基底自体を含む SB へ部分文字列を追加した形は線形式を捏造せず独立列挙",
  "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Append(u.Substring(1));\n",
  "u.Length == 3", "sb.Length == 2", ["A1", "A2", "B1", "B2"]);
test("R17-02(b) C#: 追跡できない変更（Insert）後の ToString() は従来どおり不透明で、等号は名指し停止", async () => {
  const r = await run("csharp", sbProg(
    "StringBuilder sb = new StringBuilder(); sb.Append(u); sb.Insert(0, \"z\");\n",
    "sb.ToString() == (\"z\" + u)"));
  // 不透明アトム同士でない比較は従来どおり未対応停止（捏造相関をしない）
  assert.ok(errOf(r), "受理されてしまった");
  assert.ok((errOf(r).message || "").includes("未対応"), errOf(r).message);
});
