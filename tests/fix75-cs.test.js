// B75-CS（修正バッチ75・CFAM-CS／XSEM レーン）
// (1) CFAM-CS-R32-01〜04：List／LINQ の外（HashSet／Dictionary／
//     Queue／Stack／string／Math／Enumerable 静的）でも、対応済み
//     メソッドの引数個数不一致が汎用停止「この関数は説明に対応
//     していません」に落ちていた。実在形の正本表（UNKNOWN_COLL_
//     METHODS＋VOID_INSTANCE_COUNTS から機械的に引く）を
//     HashSet／Dictionary／Queue／Stack／ReadOnlyCollection へ
//     一般化し、string は専用照合、Math／Enumerable 静的は各
//     ハンドラで、実 csc の帰属（超過＝CS1501、不足＝原則
//     CS7036、型不一致形＝CS1503）で止めるよう是正。
// (2) XSEM-R32-01：具体コレクションの Contains()（0引数）が
//     False を捏造していた（List／HashSet／Queue／Stack／
//     ReadOnlyCollection の5表面）。CS7036 で止める。fix62 の
//     ピン（未確定側の未知伝播）は維持する。
// (3) XSEM-R32-02：コレクションレシーバの Equals／ToString が
//     個数無検証で値を捏造していた。Equals()＝CS1501、
//     Equals(2引数)＝CS0176（静的 Object.Equals へのインスタンス
//     経由アクセス）、ToString(引数付き)＝CS1501 で止める。
// (4) UC-CFAM-CS-R32-01 の G30 形（統括裁定で欠陥化）：
//     int.Parse("1", 2, 3) は実在の3引数形があり真因は型不一致
//     CS1503 だが、アプリは個数へ誤帰属していた。Parse 系の
//     帰属を実 csc に合わせて是正（0個・4個以上＝CS1501、
//     変換できない追加引数＝CS1503、変換できる追加引数形は
//     未対応のオーバーロードとして名指す）。
// 期待挙動は全件、実 Roslyn csc 8.0.428 の主経路（csc.dll＋
// .NET 8.0 リファレンスパック）と対照経路（dotnet build、
// net8.0）の2経路で実測・一致を確認した。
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
const outsOf = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const ok = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
};
const okOut = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outsOf(r), expected, `${id}: ${code}`);
};
const unk = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.ok(outsOf(r).some((t) => String(t).includes("実行時に決まる")), `${id}: ${code} => ${JSON.stringify(outsOf(r))}`);
};
const ng = async (id, code, msgPart, category = "CompileError") => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
  // 汎用停止（関数自体の未対応）へ落ちていないこと
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => 汎用停止のまま: ${errOf(r).message}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\n";
const PRE = HEAD + `
int n = int.Parse(Console.ReadLine());
string u = Console.ReadLine();
List<int> inner = new List<int>(Enumerable.Range(0, n));
HashSet<int> hsi = new HashSet<int>();
int[] ai = new int[] { 1, 2 };
Dictionary<string, int> dict = new Dictionary<string, int>();
Queue<int> q = new Queue<int>();
Stack<int> st = new Stack<int>();
List<int> l = new List<int> { 2, 1 };
string t = "abc";
`;

// ---- CFAM-CS-R32-01：HashSet の個数不一致 ----
test("R32-01: HashSet メソッドの引数個数不一致が実 csc の帰属で止まる", async () => {
  await ng(CS, PRE + "hsi.Add();", "CS7036");
  await ng(CS, PRE + "hsi.Add(1, 2);", "CS1501");
  await ng(CS, PRE + "hsi.UnionWith();", "CS7036");
  await ng(CS, PRE + "hsi.UnionWith(ai, ai);", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(hsi.Remove());", "CS7036");
  // 一般化の隣接セル（実測）：複数オーバーロードの 0 引数形は CS1501
  await ng(CS, PRE + "hsi.CopyTo();", "CS1501");
  await ng(CS, PRE + "hsi.Clear(1);", "CS1501");
  // 正常形は従来どおり受理する
  await ok(CS, PRE + "hsi.Add(1);");
  await okOut(CS, PRE + "Console.WriteLine(hsi.Remove(1));", ["False"]);
  await ok(CS, PRE + "hsi.UnionWith(ai);");
});

// ---- CFAM-CS-R32-02：Dictionary／Queue／Stack の個数不一致 ----
test("R32-02: Dictionary／Queue／Stack メソッドの引数個数不一致が実 csc の帰属で止まる", async () => {
  await ng(CS, PRE + "dict.Add(u);", "CS7036");
  await ng(CS, PRE + "dict.Add(u, 1, 2);", "CS1501");
  await ng(CS, PRE + "dict.Add();", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(dict.ContainsKey());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(dict.ContainsKey(u, u));", "CS1501");
  await ng(CS, PRE + "q.Enqueue();", "CS7036");
  await ng(CS, PRE + "q.Enqueue(1, 2);", "CS1501");
  await ng(CS, PRE + "st.Push();", "CS7036");
  await ng(CS, PRE + "st.Push(1, 2);", "CS1501");
  // Remove は複数オーバーロードのため 0 引数形でも CS1501（実測）
  await ng(CS, PRE + "Console.WriteLine(dict.Remove());", "CS1501");
  await ng(CS, PRE + "dict.Clear(1);", "CS1501");
  // 一般化の隣接セル（実測）
  await ng(CS, PRE + "Console.WriteLine(dict.GetValueOrDefault());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(dict.Contains());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(q.Dequeue(1));", "CS1501");
  await ng(CS, PRE + "q.CopyTo(ai);", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(dict.EnsureCapacity());", "CS7036");
  // 正常形は従来どおり受理する
  await ok(CS, PRE + "dict.Add(u, 1);");
  await ok(CS, PRE + "q.Enqueue(1);");
  await ok(CS, PRE + "st.Push(1);");
  await okOut(CS, PRE + "Console.WriteLine(dict.ContainsKey(u));", ["False"]);
});

// ---- CFAM-CS-R32-03：string の個数不一致と型不一致形 ----
test("R32-03: string メソッドの引数個数不一致が実 csc の帰属で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(u.Substring(1, 2, 3));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(u.Substring());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(t.Substring(1, 2, 3));", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(u.Replace("a"));', "CS1501");
  await ng(CS, PRE + "Console.WriteLine(u.IndexOf());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(u.StartsWith());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(u.EndsWith());", "CS1501");
  // 型不一致形（個数は実在形に合うが変換できない）＝ CS1503
  await ng(CS, PRE + 'Console.WriteLine(u.StartsWith("a", "b"));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(u.StartsWith("a", true));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(u.IndexOf("a", "b"));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(u.IndexOf("a", 0, "b"));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(u.Replace("a", "b", "c"));', "CS1503");
  await ng(CS, PRE + "Console.WriteLine(u.Contains());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(u.Contains("a", "b"));', "CS1503");
  // 正常形は従来どおり（未確定文字列は伝播、具体文字列は実結果）
  await unk(CS, PRE + "Console.WriteLine(u.Substring(1));");
  await unk(CS, PRE + 'Console.WriteLine(u.StartsWith("a"));');
  await okOut(CS, PRE + "Console.WriteLine(t.Substring(1));", ["bc"]);
  await okOut(CS, PRE + 'Console.WriteLine(t.IndexOf("b"));', ["1"]);
});

// ---- CFAM-CS-R32-04：Math／Enumerable 静的の個数不一致 ----
test("R32-04: Math／Enumerable 静的メソッドの引数個数不一致が実 csc の帰属で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(Math.Max(1));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Max(1, 2, 3));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Min(1));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Abs());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Abs(-1, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Enumerable.Range(0).Count());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(Enumerable.Range(0, 1, 2).Count());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Enumerable.Repeat(1).Count());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(Enumerable.Repeat(1, 2, 3).Count());", "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + "Console.WriteLine(Math.Max(1, 2));", ["2"]);
  await okOut(CS, PRE + "Console.WriteLine(Math.Abs(-1));", ["1"]);
  await okOut(CS, PRE + "Console.WriteLine(Enumerable.Range(0, 3).Count());", ["3"]);
  await okOut(CS, PRE + "Console.WriteLine(Enumerable.Repeat(1, 3).Count());", ["3"]);
});

// ---- UC-CFAM-CS-R32-01（欠陥化）：Parse 系の帰属 ----
test("R32-UC1: Parse 系の追加引数形が実 csc の帰属で止まる", async () => {
  // G29：0 引数形は CS1501（従来はコードなしの個数文言）
  await ng(CS, PRE + "Console.WriteLine(int.Parse());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(int.Parse(\"1\", 2, 3, 4));", "CS1501");
  // G30：実在の3引数形（string, NumberStyles, IFormatProvider）が
  // あり真因は型不一致 CS1503（個数への誤帰属を是正）
  await ng(CS, PRE + "Console.WriteLine(int.Parse(\"1\", 2, 3));", "CS1503");
  await ng(CS, PRE + "Console.WriteLine(int.Parse(\"1\", 2));", "CS1503");
  await ng(CS, PRE + "Console.WriteLine(long.Parse(\"1\", 2, 3));", "CS1503");
  await ng(CS, PRE + "Console.WriteLine(double.Parse(\"1\", 2, 3));", "CS1503");
  await ng(CS, PRE + "Console.WriteLine(decimal.Parse(\"1\", 2, 3));", "CS1503");
  // Boolean.Parse は (string) のみ実在し、個数不一致は CS1501
  await ng(CS, PRE + "Console.WriteLine(bool.Parse(\"true\", 2));", "CS1501");
  // 変換できる追加引数形は未対応のオーバーロードとして名指す
  // （バッチ44の Double.Parse 裁定と同旨）
  await ng(CS, PRE + "Console.WriteLine(int.Parse(\"1\", null));", "は未対応です", "未対応");
  await ng(CS, PRE + "Console.WriteLine(double.Parse(\"1.5\", null));", "Double.Parse のこのオーバーロード", "未対応");
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + "Console.WriteLine(int.Parse(\"1\"));", ["1"]);
});

// ---- XSEM-R32-01：具体 Contains() の False 捏造 ----
test("XSEM-R32-01: 具体コレクションの Contains() が False を捏造せず CS7036 で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(l.Contains());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(hsi.Contains());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(q.Contains());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(st.Contains());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(l.AsReadOnly().Contains());", "CS7036");
  // 条件位置・代入位置でも捏造しない
  await ng(CS, PRE + "if (l.Contains()) Console.WriteLine(1); else Console.WriteLine(2);", "CS7036");
  await ng(CS, PRE + "bool b = l.Contains(); Console.WriteLine(b);", "CS7036");
  // 超過形は全表面 CS1501（ReadOnlyCollection 連鎖を含む）
  await ng(CS, PRE + "Console.WriteLine(l.Contains(1, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(l.AsReadOnly().Contains(1, 2));", "CS1501");
  // 正常形と未確定側のピンは維持する
  await okOut(CS, PRE + "Console.WriteLine(l.Contains(1));", ["True"]);
  await unk(CS, PRE + "Console.WriteLine(inner.Contains());");
});

// ---- XSEM-R32-02：Equals／ToString の捏造 ----
test("XSEM-R32-02: コレクションの Equals／ToString が個数無検証で値を捏造しない", async () => {
  for (const recv of ["l", "hsi", "dict", "q", "st", "l.AsReadOnly()"]) {
    await ng(CS, PRE + `Console.WriteLine(${recv}.Equals());`, "CS1501");
    await ng(CS, PRE + `Console.WriteLine(${recv}.Equals(1, 2));`, "CS0176");
    await ng(CS, PRE + `Console.WriteLine(${recv}.ToString(1));`, "CS1501");
    await ng(CS, PRE + `Console.WriteLine(${recv}.ToString(1, 2));`, "CS1501");
  }
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + "Console.WriteLine(l.Equals(l));", ["True"]);
  await okOut(CS, PRE + "Console.WriteLine(l.ToString());", ["System.Collections.Generic.List`1[System.Int32]"]);
  await okOut(CS, PRE + "Console.WriteLine(hsi.ToString());", ["System.Collections.Generic.HashSet`1[System.Int32]"]);
});

// ---- 境界：バッチ74の List 個数帰属（LIST_ARITY_COUNTS 到達範囲）は不変 ----
test("境界: バッチ74の List 個数帰属は従来どおり届く", async () => {
  await ng(CS, PRE + "inner.Add();", "CS7036");
  await ng(CS, PRE + "inner.Add(1, 2);", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(inner.Reverse(1));", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(l.Reverse(5));", "CS7036");
  await ng(CS, PRE + "l.CopyTo();", "CS1501");
  // 存在しないメソッドは従来どおり汎用停止（正直な未対応）
  for (const code of [
    PRE + "Console.WriteLine(hsi.FooBar());",
    PRE + "Console.WriteLine(dict.FooBar());",
  ]) {
    const r = await run(CS, code);
    assert.ok((errOf(r)?.message || "").includes("この関数は説明に対応していません"), `${code} => ${errOf(r)?.message}`);
  }
});
