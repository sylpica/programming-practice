// B60-CS（修正バッチ60・CSレーン）
// 第16試行 CFAM-CS-R17-01／02、XSEM-R17-01／02／03（C#分）への是正と、
// バッチ59到達経路表への軸拡張スイープ（個数軸／表示軸／演算子・
// 順序軸）で見つけた同根派生の回帰テスト。
// 正は実ランタイム：dotnet SDK 8.0.428（~/dotnet）を入力2組で実走
// して裁定した期待値に基づく。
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
const U2 = "string u2 = Console.ReadLine();\n";
const N = "int n = int.Parse(Console.ReadLine());\n";
const INNER = "List<int> inner = new List<int>(Enumerable.Range(0, n)); ";

// ---- CFAM-CS-R17-01：個数未確定の実体コレクションからの構築 ----
test("R17-01: コレクションコンストラクタが個数未確定の実体コレクションを空に具体化しない", async () => {
  await unk("csharp", CS + N + "Console.WriteLine(new List<int>(new List<int>(Enumerable.Range(0, n))).Count);");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(new List<int>(inner).Count);");
  await unk("csharp", CS + N + "Console.WriteLine(new HashSet<int>(new List<int>(Enumerable.Range(0, n))).Count);");
  await unk("csharp", CS + N + "Console.WriteLine(new Queue<int>(new Queue<int>(Enumerable.Range(0, n))).Count);");
  await unk("csharp", CS + N + "Console.WriteLine(new Stack<int>(new List<int>(Enumerable.Range(0, n))).Count);");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(new List<int>(inner).Contains(1));");
  // 個数軸の隣接表面：Capacity／コピーのコピー／配列経由／初期化子併用
  await unk("csharp", CS + N + INNER + "Console.WriteLine(new List<int>(inner).Capacity);");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(new List<int>(new List<int>(inner)).Count);");
  await unk("csharp", CS + N + "int[] arr = Enumerable.Range(0, n).ToArray(); Console.WriteLine(new List<int>(arr).Count);");
  await unk("csharp", CS + N + "int[] arr = Enumerable.Range(0, n).ToArray(); Console.WriteLine(new HashSet<int>(arr).Count);");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(new List<int>(inner){5}.Count);");
  await unk("csharp", CS + N + "Queue<int> q = new Queue<int>(Enumerable.Range(0, n)); Console.WriteLine(new Stack<int>(q).Count);");
  // 具体形は従来どおり
  await ok("csharp", CS + "Console.WriteLine(new List<int>(new List<int>(new int[]{1,2,3})).Count);", ["3"]);
  await ok("csharp", CS + "List<int> c = new List<int>(new int[]{1,2}); Console.WriteLine(new HashSet<int>(c).Count);", ["2"]);
  await ok("csharp", CS + "Console.WriteLine(new List<int>(new int[]{1,2}){5}.Count);", ["3"]);
});

// ---- CFAM-CS-R17-01 派生：個数未確定コレクションへの添字読み書き ----
test("R17-01派生: 個数未確定の List の添字読み書きが物理要素数で範囲外を捏造しない", async () => {
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner[0]);");
  await unk("csharp", CS + N + INNER + "inner.Add(7); Console.WriteLine(inner[0]);");
  await unk("csharp", CS + N + INNER + "inner[0] = 5; Console.WriteLine(inner.Count);");
  await unk("csharp", CS + N + INNER + "Console.WriteLine(inner.AsReadOnly()[0]);");
  // 負の添字は個数によらず決定的に範囲外
  await ng("csharp", CS + N + INNER + "Console.WriteLine(inner[-1]);", "範囲外", "ArgumentOutOfRangeException");
  // 具体リストの範囲外は従来どおり
  await ng("csharp", CS + "Console.WriteLine(new List<int>{1,2}[5]);", "範囲外", "ArgumentOutOfRangeException");
});

// ---- CFAM-CS-R17-02：new 式への直接インデクサ ----
test("R17-02: new 式への直接インデクサが虚偽拒否されない", async () => {
  await ok("csharp", CS + "Console.WriteLine(new int[]{1,2}[0]);", ["1"]);
  await ok("csharp", CS + 'Console.WriteLine(new string[]{"a"}[0]);', ["a"]);
  await ok("csharp", CS + "Console.WriteLine(new object[]{1.5}[0]);", ["1.5"]);
  await ok("csharp", CS + "Console.WriteLine(new List<int>(new int[]{7,8})[0]);", ["7"]);
  await ok("csharp", CS + "Console.WriteLine(new List<int>{7,8}[0]);", ["7"]);
  await ok("csharp", CS + 'Console.WriteLine(new StringBuilder("ab")[0]);', ["a"]);
  await ok("csharp", CS + "if (new int[]{5,6}[0] == 5) Console.WriteLine(1);", ["1"]);
  await ok("csharp", CS + 'Console.WriteLine(new Dictionary<string,int>{{"a",3}}["a"]);', ["3"]);
  // 宣言位置・代入位置・メンバー連鎖
  await ok("csharp", CS + "int z = new int[]{3,4}[1]; Console.WriteLine(z);", ["4"]);
  await ok("csharp", CS + 'string s = new string[]{"a"}[0]; Console.WriteLine(s);', ["a"]);
  await ok("csharp", CS + 'char c = new StringBuilder("ab")[0]; Console.WriteLine(c);', ["a"]);
  await ok("csharp", CS + "int z = 0; z = new int[]{3,4}[1]; Console.WriteLine(z);", ["4"]);
  await ok("csharp", CS + 'Console.WriteLine(new string[]{"ab"}[0].Length);', ["2"]);
  // 範囲外は実 csc どおり例外（受理して捏造しない）
  await ng("csharp", CS + 'Console.WriteLine(new StringBuilder("ab")[5]);', "範囲外", "IndexOutOfRangeException");
  // サイズ指定だけの配列生成への添字は従来どおり受理しない
  // （new int[2][0] は実 csc でも無効な形）
  const r = await run("csharp", CS + "Console.WriteLine(new int[2][0]);");
  assert.ok(errOf(r), "new int[2][0] が受理されてしまった");
});

// ---- XSEM-R17-01：Dictionary ビューの衝突可能性（順序軸） ----
test("R17-01(XSEM): Keys.Count／Values.Count が2回目の Add のキー衝突を無視しない", async () => {
  const pre = CS + U + U2 + "Dictionary<string,int> d = new Dictionary<string,int>(); ";
  await unk("csharp", pre + "d.Add(u, 1); d.Add(u2, 2); Console.WriteLine(d.Keys.Count);");
  await unk("csharp", pre + "d.Add(u, 1); d.Add(u2, 2); Console.WriteLine(d.Values.Count);");
  await unk("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); d.Add(\"k\", 2); Console.WriteLine(d.Keys.Count);");
  // d.Count と表面間で矛盾しない
  await unk("csharp", pre + "d.Add(u, 1); d.Add(u2, 2); Console.WriteLine(d.Count);");
  // 添字代入（set）で件数が増える経路でもビューは未確定を維持する
  await unk("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); d[\"k\"] = 2; Console.WriteLine(d.Keys.Count);");
  await unk("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>(); d[\"k\"] = 2; d.Add(u, 1); Console.WriteLine(d.Keys.Count);");
  // ビュー経由のコピー構築にも伝播する
  await unk("csharp", pre + "d.Add(u, 1); d.Add(u2, 2); Console.WriteLine(new List<string>(d.Keys).Count);");
  // 件数が変わり得る後続操作（Remove／TryAdd）でもビューは実数を残さない
  await unk("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); d.Remove(\"k\"); Console.WriteLine(d.Keys.Count);");
  await unk("csharp", pre + "d.Add(u, 1); d.TryAdd(u2, 2); Console.WriteLine(d.Keys.Count);");
  // 単一 Add の決定的な 1 は従来どおり（fix59 ピン）
  await ok("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); Console.WriteLine(d.Keys.Count);", ["1"]);
  // Clear 後のビューは決定的に 0
  await ok("csharp", pre + "d.Add(u, 1); d.Add(u2, 2); d.Clear(); Console.WriteLine(d.Keys.Count);", ["0"]);
});

// ---- XSEM-R17-02：Dictionary 最終状態表示の内部表現漏出 ----
test("R17-02(XSEM): 未確定を含む辞書の表示が [object Object] を焼き込まない", async () => {
  // 最終状態（vars スナップショット）に内部表現が残らない
  const r1 = await run("csharp", CS + U + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1);");
  assert.equal(errOf(r1), null);
  const j1 = JSON.stringify(r1.paths[0].vars);
  assert.ok(!j1.includes("[object Object]"), `最終状態に内部表現: ${j1}`);
  assert.ok(j1.includes("未確定のキーまたは値を含む対"), `対が未確定として保持されていない: ${j1}`);
  const r2 = await run("csharp", CS + N + 'Dictionary<string,int> d = new Dictionary<string,int>(); d.Add("a", n);');
  assert.equal(errOf(r2), null);
  assert.ok(!JSON.stringify(r2.paths[0].vars).includes("[object Object]"));
  // 具体の対は従来どおり "[a, 1]" 形式で保持される
  const r3 = await run("csharp", CS + 'Dictionary<string,int> d = new Dictionary<string,int>(); d.Add("a", 1);');
  assert.equal(errOf(r3), null);
  assert.ok(JSON.stringify(r3.paths[0].vars).includes("[a, 1]"), JSON.stringify(r3.paths[0].vars));
  // 表示軸の全経路：foreach の対表示・ToString・補間・Join・Concat・SB 追記
  const pre = CS + U + "Dictionary<string,int> d = new Dictionary<string,int>(); d.Add(u, 1); ";
  await unk("csharp", pre + "foreach (var kv in d) Console.WriteLine(kv);");
  await unk("csharp", pre + "foreach (var kv in d) Console.WriteLine(kv.ToString());");
  await unk("csharp", pre + "foreach (var kv in d) Console.WriteLine($\"{kv}\");");
  await unk("csharp", pre + 'Console.WriteLine(String.Join(",", d.Keys));');
  await unk("csharp", pre + 'Console.WriteLine(String.Join(",", d));');
  await unk("csharp", pre + "foreach (var kv in d) Console.WriteLine(string.Concat(kv));");
  await unk("csharp", pre + "StringBuilder sb = new StringBuilder(); foreach (var kv in d) sb.Append(kv); Console.WriteLine(sb);");
  await unk("csharp", CS + U + 'StringBuilder a = new StringBuilder(u); StringBuilder sb = new StringBuilder("x"); sb.Append(a); Console.WriteLine(sb);');
  // 辞書自体の表示は実 C# どおり型名
  await ok("csharp", pre + "Console.WriteLine(d);", ["System.Collections.Generic.Dictionary`2[System.String,System.Int32]"]);
  await ok("csharp", CS + 'Dictionary<string,int> d = new Dictionary<string,int>(); d.Add("a", 1); foreach (var kv in d) Console.WriteLine(kv);', ["[a, 1]"]);
});

// ---- XSEM-R17-03：書式指定検証の素通し ----
test("R17-03(XSEM): 書式指定の検証は未確定引数でも素通しにならない", async () => {
  await ng("csharp", CS + N + 'Console.WriteLine(string.Format("{0:ZZZ}", n));', "書式 'ZZZ' は未対応です", "未対応");
  await ng("csharp", CS + N + 'StringBuilder sb = new StringBuilder(); sb.AppendFormat("{0:ZZZ}", n); Console.WriteLine(sb);', "書式 'ZZZ' は未対応です", "未対応");
  await ng("csharp", CS + N + 'Console.WriteLine("{0:ZZZ}", n);', "書式 'ZZZ' は未対応です", "未対応");
  await ng("csharp", CS + N + 'Console.WriteLine(string.Format("{0} {1:ZZZ}", 5, n));', "書式 'ZZZ' は未対応です", "未対応");
  // 静的型で決まる検証（decimal／DateTime／TimeSpan／double の整数専用）
  await ng("csharp", CS + "decimal m = decimal.Parse(Console.ReadLine());\n" + 'Console.WriteLine(string.Format("{0:ZZZ}", m));', "Decimal の書式 'ZZZ' は未対応です", "未対応");
  await ng("csharp", CS + "TimeSpan t = TimeSpan.Parse(Console.ReadLine());\n" + 'Console.WriteLine(string.Format("{0:ZZZ}", t));', "TimeSpan の書式 'ZZZ' は未対応です", "未対応");
  await ng("csharp", CS + "double x = double.Parse(Console.ReadLine());\n" + 'Console.WriteLine(string.Format("{0:D}", x));', "D 書式は整数専用です", "FormatException");
  // 有効な書式指定＋未確定は伝播を維持する
  await unk("csharp", CS + N + 'Console.WriteLine(string.Format("{0:F2}", n));');
  await unk("csharp", CS + N + 'Console.WriteLine(string.Format("{0:X}", n));');
  await unk("csharp", CS + N + 'Console.WriteLine(string.Format("{0:0.00}", n));');
  // 文字列引数は実 .NET でも書式指定が無視されるため検証しない
  await unk("csharp", CS + U + 'Console.WriteLine(string.Format("{0:ZZZ}", u));');
  // 具体引数の従来動作は不変
  await ng("csharp", CS + 'Console.WriteLine(string.Format("{0:ZZZ}", 5));', "書式 'ZZZ' は未対応です", "未対応");
});
