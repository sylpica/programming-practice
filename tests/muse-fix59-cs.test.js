// B59-CS（修正バッチ59・CSレーン）
// 第15試行 CFAM-CS-R16-01〜09・11／XSEM-R16-01〜04・06〜08（C#側）／
// XPATH-R16-01 への是正の回帰テスト。
// 正は実ランタイム：dotnet SDK 8.0.428（~/dotnet）を入力2組以上で
// 実走して裁定した期待値に基づく。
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
  assert.ok(!outs(r).some((t) => typeof t === "string" && t.includes("[object Object]")), `${id}: ${code} => 内部表現の漏出`);
};

const CS = "using System;\nusing System.Collections.Generic;\nusing System.Text;\nusing System.Linq;\n";
const U = "string u = Console.ReadLine();\n";
const N = "int n = int.Parse(Console.ReadLine());\n";

// ---- R16-01：Cast／OfType は未確定要素の宣言型で裁定する ----
test("R16-01: OfType／Cast は宣言型が一致する未確定要素を脱落・虚偽停止しない", async () => {
  await ok("csharp", CS + U + "Console.WriteLine(new object[]{u}.OfType<string>().Count());", ["1"]);
  await ok("csharp", CS + N + "Console.WriteLine(new object[]{n}.OfType<int>().Count());", ["1"]);
  await unk("csharp", CS + U + "Console.WriteLine(new object[]{u}.Cast<string>().First());");
  await ok("csharp", CS + N + "Console.WriteLine(new object[]{n}.Cast<int>().Count());", ["1"]);
  await unk("csharp", CS + U + 'Console.WriteLine(new object[]{u, 42}.OfType<string>().First());');
  // 型が合わない形は従来どおり（long への OfType は 0、Cast は停止）
  await ok("csharp", CS + N + "Console.WriteLine(new object[]{n}.OfType<long>().Count());", ["0"]);
  await ng("csharp", CS + N + "Console.WriteLine(new object[]{n}.Cast<long>().Count());", "キャストできません", "InvalidCastException");
  // 宣言型が判明しない経路（List<object> へ Add）は捏造せず伝播する
  await unk("csharp", CS + U + "List<object> xs = new List<object>(); xs.Add(u); Console.WriteLine(xs.OfType<string>().Count());");
  await unk("csharp", CS + U + "List<object> xs = new List<object>(); xs.Add(u); Console.WriteLine(xs.Cast<string>().Count());");
  // 条件形が単一パスへ潰れない
  const r = await run("csharp", CS + U + "int z = 0; if (new object[]{u}.OfType<string>().Count() == 1) z = 1; Console.WriteLine(z);");
  assert.equal(errOf(r), null);
  assert.deepEqual(outs(r), ["1"]);
});

// ---- R16-02：Dictionary 初期化子は未確定キーを具体化しない ----
test("R16-02: Dictionary 初期化子（対形式・インデックス形式）の未確定キー", async () => {
  // u="a" で ArgumentException、u≠"a" で 2件 → 要素数は未確定
  await unk("csharp", CS + U + 'Dictionary<string,int> d = new Dictionary<string,int>{{u,1},{"a",2}}; Console.WriteLine(d.Count);');
  // インデックス形式は u="a" で後勝ち上書き → d["a"] は未確定
  await unk("csharp", CS + U + 'Dictionary<string,int> d = new Dictionary<string,int>{["a"]=1, [u]=2}; Console.WriteLine(d["a"]);');
  // 同一同一性の二重キーは決定的に ArgumentException（従来どおり）
  await ng("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>{{u,1},{u,2}}; Console.WriteLine(d.Count);", "同じキー", "ArgumentException");
  // 具体重複も従来どおり
  await ng("csharp", CS + 'Dictionary<string,int> d = new Dictionary<string,int>{{"a",1},{"a",2}}; Console.WriteLine(d.Count);', "同じキー", "ArgumentException");
  // エントリ1件だけなら要素数は決定的に 1
  await ok("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>{{u,1}}; Console.WriteLine(d.Count);", ["1"]);
  // 具体形は従来どおり
  await ok("csharp", CS + 'Dictionary<string,int> d = new Dictionary<string,int>{{"a",1},{"b",2}}; Console.WriteLine(d.Count);', ["2"]);
});

// ---- R16-03／XSEM-R16-02：Dictionary コピー構築と Keys／Values ビュー ----
test("R16-03: 未確定キーで登録した要素はコピー・ビューで脱落しない", async () => {
  const pre = CS + U + "Dictionary<string,int> d0 = new Dictionary<string,int>(); d0.Add(u, 1); ";
  await ok("csharp", pre + "Dictionary<string,int> d = new Dictionary<string,int>(d0); Console.WriteLine(d.Count);", ["1"]);
  await ok("csharp", pre + "Console.WriteLine(new List<string>(d0.Keys).Count);", ["1"]);
  await ok("csharp", pre + "Console.WriteLine(d0.Keys.Count);", ["1"]);
  await ok("csharp", pre + "Console.WriteLine(d0.Values.Count);", ["1"]);
  // 追加した当のキーの Keys.Contains は決定的に True
  await ok("csharp", pre + "Console.WriteLine(d0.Keys.Contains(u));", ["True"]);
  // バッチ60でピン反転（XSEM-R17-01 の裁定）：未知キーが先の順序で2回目の Add をすると、
  // 実 C# では u="k" の場合に2回目が ArgumentException で停止し到達しないため、
  // Keys.Count／Values.Count は未確定が正しい（同一状態で d.Count が未確定であることと整合）。
  // バッチ59時点のピン（"2"）は「ビュー×単一未知キー」までの検証で書かれたもので、新裁定が優先する。
  await unk("csharp", pre + 'd0.Add("k", 2); Console.WriteLine(d0.Values.Count);');
  await unk("csharp", pre + 'd0.Add("k", 2); Console.WriteLine(d0.Keys.Count);');
  // 具体形は従来どおり
  await ok("csharp", CS + 'Dictionary<string,int> d0 = new Dictionary<string,int>(); d0.Add("a", 1); Dictionary<string,int> d = new Dictionary<string,int>(d0); Console.WriteLine(d.Count); Console.WriteLine(d["a"]);', ["1", "1"]);
});

// ---- R16-04：Array 検証順序の残存3地点 ----
test("R16-04: Array.Clear／IndexOf／LastIndexOf の値非依存検証", async () => {
  const arr = 'string[] a = new string[]{"a","b"}; ';
  await ng("csharp", CS + N + arr + 'Array.Clear(a, -1, n); Console.WriteLine("done");', "範囲外", "IndexOutOfRangeException");
  await ng("csharp", CS + U + N + arr + "Console.WriteLine(Array.IndexOf(a, u, n, 99));", "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", CS + U + N + arr + "Console.WriteLine(Array.LastIndexOf(a, u, n, 99));", "範囲外", "ArgumentOutOfRangeException");
  // 有効範囲＋未確定は伝播を維持
  await unk("csharp", CS + N + arr + "Array.Clear(a, 0, n); Console.WriteLine(a[0]);");
  await unk("csharp", CS + U + arr + "Console.WriteLine(Array.IndexOf(a, u, 0, 2));");
});

// ---- R16-05：String.Join の範囲検証 ----
test("R16-05: String.Join の範囲検証は未確定要素でも素通りしない", async () => {
  const arr = 'string[] a = new string[]{u, "b"}; ';
  await ng("csharp", CS + U + arr + 'Console.WriteLine(String.Join(",", a, -1, 1));', "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", CS + U + arr + 'Console.WriteLine(String.Join(",", a, 0, 99));', "範囲外", "ArgumentOutOfRangeException");
  // 有効範囲＋未確定要素は伝播を維持
  await unk("csharp", CS + U + arr + 'Console.WriteLine(String.Join(",", a, 0, 2));');
  // 具体形は従来どおり
  await ok("csharp", CS + 'string[] a = new string[]{"x","b"}; Console.WriteLine(String.Join(",", a, 0, 2));', ["x,b"]);
});

// ---- R16-06／07／08：StringBuilder の Equals／容量／直接表示 ----
test("R16-06: StringBuilder.Equals は未確定内容を False に具体化しない", async () => {
  await unk("csharp", CS + U + 'Console.WriteLine(new StringBuilder("ab").Equals(new StringBuilder(u)));');
  await ok("csharp", CS + 'Console.WriteLine(new StringBuilder("ab").Equals(new StringBuilder("ab")));', ["True"]);
  await ok("csharp", CS + 'Console.WriteLine(new StringBuilder("ab").Equals(new StringBuilder("zz")));', ["False"]);
});
test("R16-07: EnsureCapacity（未確定）後の Capacity は具体化しない", async () => {
  await unk("csharp", CS + N + 'StringBuilder sb = new StringBuilder("ab"); sb.EnsureCapacity(n); Console.WriteLine(sb.Capacity);');
  await ok("csharp", CS + 'StringBuilder sb = new StringBuilder("ab"); sb.EnsureCapacity(100); Console.WriteLine(sb.Capacity);', ["100"]);
});
test("R16-08: StringBuilder の直接表示は未確定内容を脱落させない", async () => {
  await unk("csharp", CS + U + "StringBuilder sb = new StringBuilder(u); Console.WriteLine(sb);");
  await unk("csharp", CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); Console.WriteLine(sb);');
  await unk("csharp", CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); Console.WriteLine($"{sb}");');
  await unk("csharp", CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); Console.Write(sb);');
  await unk("csharp", CS + U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); Console.WriteLine(String.Format("{0}", sb));');
  await ok("csharp", CS + 'StringBuilder sb = new StringBuilder("ab"); Console.WriteLine(sb);', ["ab"]);
});

// ---- R16-09：object[] 初期化子は具体要素を破壊しない ----
test("R16-09: object[] 初期化子の要素は元の型・値のまま保持される", async () => {
  await ok("csharp", CS + 'object[] a = new object[]{"x"}; Console.WriteLine(a[0]);', ["x"]);
  await ok("csharp", CS + 'string w = "x"; object[] a = new object[]{w}; Console.WriteLine(a[0]);', ["x"]);
  await ok("csharp", CS + "object[] a = new object[]{true}; Console.WriteLine(a[0]);", ["True"]);
  await ok("csharp", CS + "object[] a = new object[]{null}; Console.WriteLine(a.Length);", ["1"]);
  await ok("csharp", CS + 'object[] a = new object[]{42, "x"}; Console.WriteLine(a[1]);', ["x"]);
  await ok("csharp", CS + "object[] a = new object[]{1.5}; Console.WriteLine(a[0]);", ["1.5"]);
  await ok("csharp", CS + "object[] a = new object[]{2.5, 3.5}; Console.WriteLine(a[1]);", ["3.5"]);
  await ok("csharp", CS + "object[] a = new object[]{'c'}; Console.WriteLine(a[0]);", ["c"]);
  await ok("csharp", CS + "object[] a = new object[]{42}; Console.WriteLine(a[0]);", ["42"]);
  // int[]{1.5} の正当な拒否は維持
  await ng("csharp", CS + "int[] a = new int[]{1.5}; Console.WriteLine(a[0]);", null, null);
});

// ---- R16-11：コレクションコンストラクタへの LINQ 結果 ----
test("R16-11: 未確定を含むシーケンスのコレクションコンストラクタは虚偽停止しない", async () => {
  await unk("csharp", CS + N + "Console.WriteLine(new List<int>(Enumerable.Range(0, n)).Count);");
  await unk("csharp", CS + N + "Console.WriteLine(new List<int>(Enumerable.Repeat(1, n)).Count);");
  await unk("csharp", CS + N + "Console.WriteLine(new Queue<int>(Enumerable.Range(0, n)).Count);");
  await unk("csharp", CS + N + "Console.WriteLine(new Stack<int>(Enumerable.Range(0, n)).Count);");
  await unk("csharp", CS + N + "Console.WriteLine(new HashSet<int>(Enumerable.Range(0, n)).Count);");
  await unk("csharp", CS + U + 'string[] a = new string[]{u, "b"}; Console.WriteLine(new List<string>(a.Where(x => true)).Count);');
  await unk("csharp", CS + U + 'string[] a = new string[]{u, "b"}; Console.WriteLine(new List<string>(a.Distinct()).Count);');
  await unk("csharp", CS + N + "int[] arr = Enumerable.Range(0, n).ToArray(); Console.WriteLine(arr.Length);");
  // 具体形は従来どおり
  await ok("csharp", CS + "Console.WriteLine(new List<int>(Enumerable.Range(0, 3)).Count);", ["3"]);
});

// ---- XSEM-R16-01：HashSet 変数形の集合演算・コンストラクタ ----
test("XSEM-R16-01: Add で構築した HashSet 変数を渡す形も具体化しない", async () => {
  const pre = CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); hs.Add("b"); HashSet<string> o = new HashSet<string>(); o.Add(u); o.Add("a"); ';
  await unk("csharp", pre + "Console.WriteLine(new HashSet<string>(o).Count);");
  await unk("csharp", pre + "hs.UnionWith(o); Console.WriteLine(hs.Count);");
  await unk("csharp", pre + 'hs.UnionWith(o); Console.WriteLine(hs.Contains("zzz"));');
  await unk("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); HashSet<string> o = new HashSet<string>(); o.Add(u); Console.WriteLine(hs.Overlaps(o));');
  await unk("csharp", CS + U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); HashSet<string> o = new HashSet<string>(); o.Add(u); Console.WriteLine(hs.IsSupersetOf(o));');
  // 具体形は従来どおり
  await ok("csharp", CS + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); HashSet<string> o = new HashSet<string>(); o.Add("b"); hs.UnionWith(o); Console.WriteLine(hs.Count);', ["2"]);
});

// ---- XSEM-R16-03：List.RemoveAll の変更効果 ----
test("XSEM-R16-03: RemoveAll は決定的な除去を適用し、定まらない要素数を持ち越さない", async () => {
  const pre = CS + U + "List<string> xs = new List<string>(); xs.Add(u); xs.Add(\"a\"); ";
  await unk("csharp", pre + "xs.RemoveAll(x => x == u); Console.WriteLine(xs.Count);");
  await unk("csharp", pre + 'xs.RemoveAll(x => x == "zzz"); Console.WriteLine(xs.Count);');
  // 戻り値も未確定のまま（従来どおり）
  await unk("csharp", pre + 'Console.WriteLine(xs.RemoveAll(x => x == "zzz"));');
  // 具体形は従来どおり
  await ok("csharp", CS + 'List<string> xs = new List<string>(); xs.Add("a"); xs.Add("b"); Console.WriteLine(xs.RemoveAll(x => x == "a")); Console.WriteLine(xs.Count);', ["1", "1"]);
});

// ---- XSEM-R16-04：ForEach は未確定要素でも本体を実行する ----
test("XSEM-R16-04: List.ForEach／Array.ForEach は本体の効果を落とさない", async () => {
  await ok("csharp", CS + U + "List<string> xs = new List<string>(); xs.Add(u); int z = 0; xs.ForEach(x => z++); Console.WriteLine(z);", ["1"]);
  await ok("csharp", CS + U + "string[] a = new string[]{u}; int z = 0; Array.ForEach(a, x => z++); Console.WriteLine(z);", ["1"]);
  await unk("csharp", CS + U + "List<string> xs = new List<string>(); xs.Add(u); int z = 0; xs.ForEach(x => z += x.Length); Console.WriteLine(z);");
  const r = await run("csharp", CS + U + 'List<string> xs = new List<string>(); xs.Add(u); xs.Add("a"); xs.ForEach(x => Console.WriteLine(x));');
  assert.equal(errOf(r), null);
  assert.equal(outs(r).length, 2, `outs=${JSON.stringify(outs(r))}`);
  assert.ok(outs(r)[1] === "a" && String(outs(r)[0]).includes("実行時に決まる"), JSON.stringify(outs(r)));
  // 具体形は従来どおり
  await ok("csharp", CS + 'List<string> xs = new List<string>(); xs.Add("ab"); xs.Add("c"); int z = 0; xs.ForEach(x => z += x.Length); Console.WriteLine(z);', ["3"]);
});

// ---- XSEM-R16-06：値非依存検証の素通し（Clamp／SB.Remove） ----
test("XSEM-R16-06: Math.Clamp の逆転境界と StringBuilder.Remove の長さ超過", async () => {
  await ng("csharp", CS + N + "Console.WriteLine(Math.Clamp(n, 10, 1));", "min が max より大きい", "ArgumentException");
  await ng("csharp", CS + N + 'StringBuilder sb = new StringBuilder("ab"); sb.Remove(n, 999); Console.WriteLine("done");', "範囲外", "ArgumentOutOfRangeException");
  await ng("csharp", CS + N + 'StringBuilder sb = new StringBuilder("ab"); sb.Remove(n, 3); Console.WriteLine("done");', "範囲外", "ArgumentOutOfRangeException");
  // 値依存の形は伝播を維持
  await unk("csharp", CS + N + 'StringBuilder sb = new StringBuilder("ab"); sb.Remove(n, 2); Console.WriteLine(sb.ToString());');
  await unk("csharp", CS + N + "Console.WriteLine(Math.Clamp(n, 1, 10));");
  // 具体形は従来どおり
  await ng("csharp", CS + "Console.WriteLine(Math.Clamp(5, 10, 1));", "min が max より大きい", "ArgumentException");
});

// ---- XSEM-R16-07：char.Parse の虚偽原因 ----
test("XSEM-R16-07: char.Parse は未確定文字列を伝播させる", async () => {
  await unk("csharp", CS + U + "Console.WriteLine(char.Parse(u));");
  await ok("csharp", CS + 'Console.WriteLine(char.Parse("a"));', ["a"]);
  await ng("csharp", CS + 'Console.WriteLine(char.Parse("ab"));', "長さ1", "FormatException");
});

// ---- XSEM-R16-08：三項分岐位置の配列初期化子 ----
test("XSEM-R16-08: 三項分岐位置の配列初期化子は虚偽原因で止まらない", async () => {
  await unk("csharp", CS + N + U + 'string[] a = n > 0 ? new string[]{u} : new string[]{"x"}; Console.WriteLine(a[0]);');
  await unk("csharp", CS + N + 'int[] a = n > 0 ? new int[]{n} : new int[]{1}; Console.WriteLine(a[0]);');
  await unk("csharp", CS + N + U + 'string[] a = n > 0 ? new string[]{u} : new string[]{"x"}; Console.WriteLine(a.Length);');
  // 具体要素・具体条件の三項は従来どおり
  await ok("csharp", CS + 'int m = 1; string[] a = m > 0 ? new string[]{"p"} : new string[]{"x"}; Console.WriteLine(a[0]);', ["p"]);
});

// ---- XPATH-R16-01：string.Concat の正準形 ----
test("XPATH-R16-01: string.Concat は + 形と同じ正準形で長さが相関する", async () => {
  const zOuts = async (code) => {
    const r = await run("csharp", code);
    assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
    return outs(r).sort();
  };
  assert.deepEqual(await zOuts(CS + U + 'int z=0; if (u.Length == 1) z+=1; if (string.Concat(u, "ab").Length == 3) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  assert.deepEqual(await zOuts(CS + U + 'int z=0; if (u.Length == 1) z+=1; if (String.Concat("ab", u, "cd").Length == 5) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  assert.deepEqual(await zOuts(CS + U + 'int z=0; if (u.Length == 1) z+=1; if ((string.Concat(u, "ab") + "cd").Length == 5) z+=2; Console.WriteLine(z);'), ["0", "3"]);
  // + 形との等号比較は「未対応」で止まらず同一値として相関する
  const r = await run("csharp", CS + U + 'int z=0; if ((u + "ab") == string.Concat(u, "ab")) z=1; Console.WriteLine(z);');
  assert.equal(errOf(r), null);
  assert.deepEqual(outs(r), ["1"]);
  // 具体形は従来どおり
  await ok("csharp", CS + 'Console.WriteLine(string.Concat("a", "b", "c"));', ["abc"]);
});

// ---- 到達経路ベース洗い直し（軸1：データの形 × 軸2：操作）の抜粋固定 ----
// 各行が1組合せ。期待は実 csc 8.0.428 の両ケース裁定に基づく
// （unk＝未確定として伝播／ok＝決定的な具体値／ng＝値非依存の検証で停止）。
const SWEEP = [
  // LINQ × 変換・集計（リテラル／変数／メソッド戻り値／ビュー経由）
  ["ok:1", U + "Console.WriteLine(new object[]{u}.OfType<string>().Count());"],
  ["ok:2", U + 'string[] a = new string[]{u, "b"}; Console.WriteLine(a.Select(x => x).Count());'],
  ["ok:2", U + 'string[] a = new string[]{u, "b"}; Console.WriteLine(a.ToList().Count);'],
  ["unk", U + 'string[] a = new string[]{u, "b"}; Console.WriteLine(a.ToHashSet().Count);'],
  // Dictionary × 生成・変更・ビュー・インデクサ
  ["unk", U + 'Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); Console.WriteLine(d.Count);'],
  ["ok:1", U + 'Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); Console.WriteLine(d.Keys.Count);'],
  ["unk", U + 'Dictionary<string,int> d = new Dictionary<string,int>(); d.Add("a", 1); d.Add(u, 2); Console.WriteLine(d["a"]);'],
  ["unk", U + 'Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); Console.WriteLine(d.ContainsKey("a"));'],
  // HashSet × 生成・集合演算・重複排除
  ["unk", U + 'HashSet<string> hs = new HashSet<string>{u, "a"}; Console.WriteLine(hs.Count);'],
  ["unk", U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); hs.Add(u); Console.WriteLine(hs.Count);'],
  ["unk", U + 'HashSet<string> hs = new HashSet<string>(); hs.Add("a"); HashSet<string> o = new HashSet<string>(); o.Add(u); Console.WriteLine(hs.SetEquals(o));'],
  // List × 変更・列挙生成・集計
  ["ok:1", U + "List<string> xs = new List<string>(); xs.Add(u); Console.WriteLine(xs.Count);"],
  ["unk", U + 'List<string> xs = new List<string>(); xs.Add(u); Console.WriteLine(xs.Contains("a"));'],
  ["unk", U + "List<string> xs = new List<string>(); xs.Add(u); Console.WriteLine(xs.FindAll(x => x == u).Count);"],
  // Array × 検証順序・変更・検索
  ["ng:IndexOutOfRangeException", N + 'string[] a = new string[]{"a","b"}; Array.Clear(a, -1, n);'],
  ["ng:ArgumentOutOfRangeException", U + N + 'string[] a = new string[]{"a","b"}; Console.WriteLine(Array.IndexOf(a, u, n, 99));'],
  ["unk", U + 'string[] a = new string[]{u, "b"}; Array.Sort(a); Console.WriteLine(a[0]);'],
  // StringBuilder × 変更・検証・表示・比較
  ["unk", U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); Console.WriteLine(sb.Length);'],
  ["unk", U + 'StringBuilder sb = new StringBuilder("ab"); sb.Append(u); Console.WriteLine(sb.ToString());'],
  ["ng:ArgumentOutOfRangeException", N + 'StringBuilder sb = new StringBuilder("ab"); sb.Remove(n, 999);'],
  ["unk", N + 'StringBuilder sb = new StringBuilder("ab"); sb.EnsureCapacity(n); Console.WriteLine(sb.Capacity);'],
  // 文字列メソッド × 変換・検証・連結
  ["unk", U + "Console.WriteLine(char.Parse(u));"],
  ["unk", U + 'Console.WriteLine(string.Concat(u, "ab").Length);'],
  ["ng:ArgumentOutOfRangeException", U + 'string[] a = new string[]{u, "b"}; Console.WriteLine(String.Join(",", a, 0, 99));'],
  ["unk", U + 'Console.WriteLine(u.Substring(0, 1));'],
];
test("SWEEP: 到達経路ベースの組合せで具体化・虚偽停止・例外パス欠落が無い", async () => {
  for (const [expect, body] of SWEEP) {
    const code = CS + body;
    if (expect === "unk") await unk("csharp", code);
    else if (expect.startsWith("ok:")) await ok("csharp", code, [expect.slice(3)]);
    else if (expect.startsWith("ng:")) await ng("csharp", code, null, expect.slice(3));
  }
});
