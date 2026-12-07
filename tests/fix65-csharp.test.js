// B65-CS（修正バッチ65・C#レーン）
// 第21試行（conv-r22）の C# 所見への是正の回帰テスト：
//   統合件1（XSEM-R22-01(a)(b) ≡ CFAM-CS-R22-01）：解決表の次の
//     外周。バッチ64の列挙が Count／LongCount／Any／All に限られ、
//     遅延シーケンス上・静的形 Enumerable.* の Sum／Min／Max／
//     Average、Contains／SequenceEqual、実体化変換 ToDictionary／
//     ToLookup の戻りで値非依存検証が素通しした。処方はメソッド名
//     の列挙追加ではなく「メソッド族×レシーバ出自」の格子化。
//   統合件2（CFAM-CS-R22-02 ≡ XSEM-R22-01(c)）：ConvertAll の
//     要素型がラムダ出力型でなくレシーバ要素型で誤解決され、
//     素通し（string→int）と行き過ぎ（int→string）が両方向に発生。
//   XSEM-R22-02（P3）：void メソッド戻りの値位置使用が虚偽原因
//     （NullReferenceException）／無言受理だった。連鎖・引数の
//     値位置で実 C# のコンパイルエラー相当の停止に統一。
//   XPARSE-R22-01（P3）：三項で包んだ型不一致が代入×未確定条件
//     で素通し（宣言側はバッチ64で停止済み）。
//   XPARSE-R22-02（P3）：foreach 反復変数の要素変換が無検査
//     （実 csc CS0030）。
//   XPARSE-R22-03（P3）：引数位置の要素型変換が無検査
//     （実 csc CS1503：コンストラクタ引数・Add 引数）。
// 期待挙動の正は実ランタイム：dotnet SDK 8.0.428（Roslyn csc）
// で各形のエラーコードを実測したもの（CS1061／CS0023／CS0029／
// CS0030／CS1503、および受理形のコンパイル成功）。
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
const ng = async (id, code, msgPart, category) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
};
const unk = async (id, code) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.ok(
    outs(r).some((t) => typeof t === "string" && t.includes("実行時に決まる")),
    `${id}: ${code} => outs=${JSON.stringify(outs(r))}`,
  );
};

const CS = "csharp";
const PRE = `
int n = int.Parse(Console.ReadLine());
string u = Console.ReadLine();
List<int> inner = new List<int>(Enumerable.Range(0, n));
List<string> ls = new List<string>();
ls.Add(u);
`;

// ---- 統合件1(a)：遅延シーケンス上の数値集約戻り ----
test("B65-CS 統合件1: 遅延 Sum/Min/Max/Average の戻りで検証が届く", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Sum().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Min().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Max().FooProp);`);
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Average().ToString("ZZZ"));`);
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Sum(x => x).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.Select(x => x + 1).Sum().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.Skip(1).Sum().FooBar());`);
  // 正当形は受理（未確定のまま伝播）
  await unk(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Sum());`);
  await unk(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Average());`);
});

test("B65-CS 統合件1: 静的形 Enumerable.* の集約・bool 戻り", async () => {
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Sum(inner.Where(x => x > 0)).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Max(inner.Where(x => x > 0)).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Contains(inner, 1).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(Enumerable.SequenceEqual(inner, inner).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(Enumerable.Contains(inner.Where(x => x > 0), 1).FooBar());`);
});

test("B65-CS 統合件1: 遅延 bool 戻り（Contains/SequenceEqual）と文字列レシーバ", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).Contains(1).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).SequenceEqual(inner).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.Select(x => x + 1).Contains(2).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(u.Sum().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(u.Min().FooBar());`);
});

// ---- 統合件1(b)：ToDictionary／ToLookup の戻り ----
test("B65-CS 統合件1: ToDictionary/ToLookup の戻りで検証が届く", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x).Count.FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x)[0].FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x).First().Value.FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x, x => x.ToString())[0].Substring(1, 2, 3));`);
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x).FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.ToLookup(x => x).Count.FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(Enumerable.ToDictionary(inner, x => x).Count.FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).ToDictionary(x => x).Count.FooBar());`);
  // 三項で包んだ形でも素通ししない
  await ng(CS, PRE + `Console.WriteLine((n > 0 ? inner.ToDictionary(x => x) : inner.ToDictionary(x => x)).FooBar());`);
  // 正当形は受理
  await unk(CS, PRE + `Console.WriteLine(inner.ToDictionary(x => x).Count + 1);`);
});

// ---- 統合件2：ConvertAll の要素型はラムダ出力型 ----
test("B65-CS 統合件2: ConvertAll の要素型はラムダ出力型で解決する", async () => {
  // string→int：従来は string と誤解決され R13-02 の伝播に紛れた
  await ng(CS, PRE + `Console.WriteLine(ls.ConvertAll(x => x.Length)[0].FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(ls.ConvertAll(x => x.Length).First().FooBar());`);
  await ng(CS, PRE + `Console.WriteLine(ls.ConvertAll(x => int.Parse(x))[0].FooBar());`);
  // int→string：従来は int と誤解決され R13-02 裁定に反して停止
  // していた。格納形と同じく不透明伝播が正しい。
  await unk(CS, PRE + `Console.WriteLine(inner.ConvertAll(x => x.ToString())[0].FooBar());`);
  await unk(CS, PRE + `Console.WriteLine(inner.ConvertAll(x => x.ToString())[0].Length);`);
  // 同型変換・正当な利用は従来どおり
  await unk(CS, PRE + `Console.WriteLine(inner.ConvertAll(x => x + 1)[0] + 1);`);
});

// ---- 意図的伝播の境界は維持 ----
test("B65-CS 境界: 遅延シーケンスの要素抽出は伝播のまま", async () => {
  await unk(CS, PRE + `Console.WriteLine(inner.Where(x => x > 0).First().FooBar());`);
  await unk(CS, PRE + `Console.WriteLine(inner.Select(x => x + 1).First().FooBar());`);
  await unk(CS, PRE + `Console.WriteLine(inner.Skip(1).ToList()[0].FooBar());`);
});

// ---- XSEM-R22-02：void 戻りの値位置 ----
test("B65-CS R22-02: void 戻りの連鎖は NullReference でなくコンパイルエラーで止まる", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Reverse().Count());`, "void", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Sort().FooBar());`, "void", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Clear().FooBar());`, "void", "CompileError");
  await ng(CS, PRE + `Queue<int> q = new Queue<int>(); Console.WriteLine(q.Enqueue(1).FooBar());`, "void", "CompileError");
  await ng(CS, PRE + `Console.WriteLine(inner.Reverse().FooProp);`, "void", "CompileError");
});

test("B65-CS R22-02: void 戻りの引数位置も止まる。文位置は従来どおり受理", async () => {
  await ng(CS, PRE + `Console.WriteLine(inner.Add(1));`, "void", "CompileError");
  // 文としての呼び出しは正常に受理され、後続も正しい
  await ok(CS, PRE + `inner.Reverse(); inner.Sort(); Console.WriteLine(inner.Count);`);
  // 代入・条件位置は従来どおり停止（回帰確認）
  await ng(CS, PRE + `int x = inner.Sort();`);
  await ng(CS, PRE + `if (inner.Sort()) { Console.WriteLine(1); }`);
});

// ---- XPARSE-R22-01：三項×代入×未確定条件 ----
test("B65-CS XPARSE-R22-01: 三項で包んだ型不一致は代入×未確定条件でも止まる", async () => {
  await ng(CS, PRE + `double[] d = new double[1]; d = u.Length > 0 ? new int[]{1, 2} : new double[]{3}; Console.WriteLine(d[0]);`, "配列型が一致しません", "CompileError");
  await ng(CS, PRE + `double[] d = new double[1]; d = u.Length > 0 ? new double[]{3} : new int[]{1, 2}; Console.WriteLine(d[0]);`, "配列型が一致しません", "CompileError");
  await ng(CS, PRE + `int[] a = new int[1]; a = u.Length > 0 ? new List<int>{7}.ToArray() : new double[]{3}; Console.WriteLine(a[0]);`, "配列型が一致しません", "CompileError");
  // 両分岐とも正当な形は受理（未確定表示）
  await unk(CS, PRE + `double[] d = new double[1]; d = u.Length > 0 ? new double[]{1} : new double[]{3}; Console.WriteLine(d[0]);`);
});

// ---- XPARSE-R22-02：foreach 反復変数の要素変換 ----
test("B65-CS XPARSE-R22-02: foreach の要素変換が無い組合せは CS0030 で止まる", async () => {
  await ng(CS, `foreach (int x in new List<string>{"a"}) { Console.WriteLine(x); }`, "CS0030", "CompileError");
  await ng(CS, `foreach (string x in new int[]{1}) { Console.WriteLine(x); }`, "CS0030", "CompileError");
  await ng(CS, `foreach (int x in new string[]{"a"}) { Console.WriteLine(x); }`, "CS0030", "CompileError");
  await ng(CS, PRE + `foreach (int x in ls) { Console.WriteLine(x); }`, "CS0030", "CompileError");
  await ng(CS, `int[] a = {1}; foreach (string x in a) { Console.WriteLine(x); }`, "CS0030", "CompileError");
});

test("B65-CS XPARSE-R22-02: 変換が存在する組合せは受理を維持", async () => {
  await ok(CS, `foreach (long x in new int[]{1}) { Console.WriteLine(x); }`, ["1"]);
  await ok(CS, `foreach (double x in new int[]{1}) { Console.WriteLine(x); }`);
  await ok(CS, `foreach (object x in new int[]{1}) { Console.WriteLine(x); }`, ["1"]);
  await ok(CS, `foreach (int c in "ab") { Console.WriteLine(c); }`, ["97", "98"]);
  await ok(CS, `foreach (var x in new int[]{1}) { Console.WriteLine(x); }`, ["1"]);
  // double→int は明示変換が存在するため受理（実 csc で確認）
  await ok(CS, `foreach (int x in new double[]{1.5}) { Console.WriteLine(x); }`, ["1"]);
});

// ---- XPARSE-R22-03：引数位置の要素型変換 ----
test("B65-CS XPARSE-R22-03: 引数位置の要素型変換が無い形は CS1503 で止まる", async () => {
  await ng(CS, `List<int> l = new List<int>(new string[]{"a"}); Console.WriteLine(l[0]);`, "CS1503", "CompileError");
  await ng(CS, `List<int> l = new List<int>(); l.Add("a"); Console.WriteLine(l[0]);`, "CS1503", "CompileError");
  await ng(CS, `List<int> l = new List<int>(); l.Add(1.5);`, "CS1503", "CompileError");
  await ng(CS, PRE + `Queue<int> q = new Queue<int>(); q.Enqueue(u);`, "CS1503", "CompileError");
});

test("B65-CS XPARSE-R22-03: 正当な引数は受理を維持", async () => {
  await ok(CS, `List<int> l = new List<int>(new int[]{1}); l.Add(2); Console.WriteLine(l[0] + l[1]);`, ["3"]);
  await ok(CS, `List<long> l = new List<long>(); l.Add(1); Console.WriteLine(l[0]);`, ["1"]);
  await ok(CS, PRE + `List<string> l = new List<string>(); l.Add(u); Console.WriteLine(l.Count);`);
  await ok(CS, `HashSet<int> h = new HashSet<int>(new int[]{1, 2}); Console.WriteLine(h.Count);`, ["2"]);
});
