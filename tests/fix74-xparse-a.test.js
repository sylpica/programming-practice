// B74-XPARSE-A（修正バッチ74・XPARSE-A レーン）
// 第30試行（conv-r31）の欠陥 XPARSE-A-R31-01（P3）と、候補
// UC-XPARSE-A-R31-02（統括裁定でバッチ74の欠陥として是正対象化）
// への是正の回帰テスト：
//   (1) R31-01：範囲演算子（..）の名指しが添字外の識別子始まり／
//       先頭ドット形の範囲式に届かず別原因表示のまま残っていた
//       （バッチ73是正 UC-XPARSE-A-R30-02 と同機構の添字外残余）。
//       是正は transformSource の名指しの一般化：コレクション式の
//       spread 要素の位置（最内ブラケットが添字でない [ で直前の
//       有意文字が [ か , ）にある「..」だけを従来表示のまま残し、
//       それ以外の隣接「..」は位置によらず名指す。添字内の全表面
//       （バッチ73で固定済み）は壊さない。
//   (2) R31-02：null 許容接尾辞「!」（a![0]／a![..2] 等）が
//       「) が必要です」の別原因表示で拒否されていた（実 csc は
//       受理し、実行時は no-op）。是正はパーサの主式の後置処理への
//       一般形の接続（ScriptParser の後置ループ＋c-family の外側
//       ループ、読み飛ばしは csTakeNullForgiving に集約）。実 csc
//       が拒否する3形（重複 CS8715／代入先そのもの CS8598／
//       括弧で包んだ名前・メンバー連鎖 CS1525）は黙って受理せず
//       真因を名指して止める。
// 期待挙動の正は実 csc 8.0.428（Roslyn）の実測（表面行列52件＋
// 追加確認4件を実コンパイルで裁定）。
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

const CS = "csharp";
const ARR = `int[] a = {1,2,3}; `;
const RANGE = "範囲演算子（..）";

// ---- R31-01：証跡の6表面（引数／括弧／別名／空白／三項／先頭ドット） ----
test("B74 XPARSE-A R31-01: 証跡6表面は範囲演算子の名指しで止まる", async () => {
  await ng(CS, ARR + `int x = 0; Console.WriteLine(x..2);`, RANGE, "未対応");
  await ng(CS, ARR + `int x = 0; Console.WriteLine((x..2));`, RANGE, "未対応");
  await ng(CS, ARR + `int y = 1; Console.WriteLine((y..5));`, RANGE, "未対応");
  await ng(CS, ARR + `int x = 0; Console.WriteLine(x .. 2);`, RANGE, "未対応");
  await ng(CS, ARR + `int x = 0; Console.WriteLine(true ? x..2 : x..4);`, RANGE, "未対応");
  await ng(CS, ARR + `Console.WriteLine(..2);`, RANGE, "未対応");
});

// ---- R31-01：一般形（位置・端点の形によらず名指し） ----
test("B74 XPARSE-A R31-01: 一般形（末尾省略・メンバー端点・算術内・代入位置・while・補間ホール）", async () => {
  await ng(CS, ARR + `int x = 0; Console.WriteLine(x..);`, RANGE, "未対応");
  await ng(CS, ARR + `int x = 0; Console.WriteLine(x..a.Length);`, RANGE, "未対応");
  await ng(CS, ARR + `Console.WriteLine(a.Length..2);`, RANGE, "未対応");
  await ng(CS, ARR + `int x = 0; Console.WriteLine(1 + x..2);`, RANGE, "未対応");
  await ng(CS, ARR + `int x = 0; int n = x..2;`, RANGE, "未対応");
  await ng(CS, ARR + `int x = 0; while (x..2 == null) {}`, RANGE, "未対応");
  await ng(CS, ARR + 'int x = 0; Console.WriteLine($"{x..2}");', RANGE, "未対応");
  // 添字外形が添字引数の中にある場合も名指し（バッチ73の添字内固定と同結論）
  await ng(CS, ARR + `int x = 0; Console.WriteLine(a[x..2]);`, RANGE, "未対応");
});

// ---- R31-01：バッチ72／73で固定済みの表面と対照ピンは不変 ----
test("B74 XPARSE-A R31-01: 既存固定（添字内・数値直結）と spread 等の対照ピンは不変", async () => {
  await ng(CS, ARR + `Console.WriteLine(a[..2].Length);`, RANGE, "未対応");
  await ng(CS, ARR + `Console.WriteLine(a[1 .. 2].Length);`, RANGE, "未対応");
  await ng(CS, ARR + `Console.WriteLine(a[(1)..2].Length);`, RANGE, "未対応");
  await ng(CS, `var r = 1..2;`, RANGE, "未対応");
  await ng(CS, ARR + `Console.WriteLine(a[^1]);`, "末尾からのインデックス（^）", "未対応");
  // コレクション式の spread は範囲演算子ではないため名指ししない（fix73 のピンのまま）
  await ng(CS, ARR + `int[] b = [..a];`, "式を解釈できません");
  await ng(CS, ARR + `int[] b = [..a, 4];`, "式を解釈できません");
  // 空白を挟む「. .2」は実 csc でも範囲演算子ではないため名指ししない
  await ng(CS, ARR + `Console.WriteLine(a[. .2].Length);`, "式を解釈できません");
  // 通常のメンバーアクセス・小数・文字列内のドットは不変
  await ok(CS, ARR + `Console.WriteLine(a.Length);`, ["3"]);
  await ok(CS, `Console.WriteLine(1.5);`, ["1.5"]);
  await ok(CS, `string[] a = {"x..y", "z"}; Console.WriteLine(a[0]);`, ["x..y"]);
});

// ---- R31-02：実 csc 受理形は実行時 no-op として受理される ----
test("B74 XPARSE-A R31-02: 受理形（添字・メンバー・呼出・プロパティ・空白形）", async () => {
  await ok(CS, ARR + `Console.WriteLine(a![0]);`, ["1"]);
  await ok(CS, ARR + `Console.WriteLine(a!.Length);`, ["3"]);
  await ok(CS, ARR + `Console.WriteLine(a! [0]);`, ["1"]);
  await ok(CS, ARR + `Console.WriteLine(a ! [0]);`, ["1"]);
  await ok(CS, `string s = "abc"; Console.WriteLine(s![0]);`, ["a"]);
  await ok(CS, `string s = "abc"; Console.WriteLine(s!.ToString());`, ["abc"]);
  await ok(CS, `List<int> l = new List<int>{1,2,3}; Console.WriteLine(l![1]);`, ["2"]);
  await ok(CS, `List<int> l = new List<int>{1,2,3}; Console.WriteLine(l!.Count);`, ["3"]);
  await ok(CS, `List<int> l = new List<int>{1,2,3}; l!.Add(4); Console.WriteLine(l.Count);`, ["4"]);
  await ok(CS, ARR + `Console.WriteLine(a[a![0]]);`, ["2"]);
  await ok(CS, ARR + `Console.WriteLine((a!)[0]);`, ["1"]);
  await ok(CS, ARR + `Console.WriteLine(new int[]{1,2}![0]);`, ["1"]);
  await ok(CS, `Console.WriteLine("abc"![0]);`, ["a"]);
  await ok(CS, `Console.WriteLine(5!);`, ["5"]);
});

test("B74 XPARSE-A R31-02: 受理形（条件・論理・否定の被演算子・キャスト・foreach・補間・代入先）", async () => {
  await ok(CS, ARR + `Console.WriteLine(true ? a![0] : 0);`, ["1"]);
  await ok(CS, ARR + `Console.WriteLine(a! != null);`, ["True"]);
  await ok(CS, ARR + `Console.WriteLine(a! != null && a![0] > 0);`, ["True"]);
  await ok(CS, ARR + `bool b = true; bool nb = !b!; Console.WriteLine(nb);`, ["False"]);
  await ok(CS, `double dd = 1.9; Console.WriteLine((int)dd!);`, ["1"]);
  await ok(CS, ARR + `foreach (var e in a!) Console.WriteLine(e);`, ["1", "2", "3"]);
  await ok(CS, ARR + 'Console.WriteLine($"{a![0]}");', ["1"]);
  // 代入先の添字・複合代入・後置 ++ は実 csc も受理（CS8598 の対象外）
  await ok(CS, ARR + `a![0] = 9; Console.WriteLine(a[0]);`, ["9"]);
  await ok(CS, ARR + `a![0] += 5; Console.WriteLine(a[0]);`, ["6"]);
  await ok(CS, ARR + `int x = 1; x!++; Console.WriteLine(x);`, ["2"]);
  await ok(CS, ARR + `a![0]++; Console.WriteLine(a[0]);`, ["2"]);
  // 添字・呼出の結果への適用は重複ではない（実 csc も受理）
  await ok(CS, ARR + `Console.WriteLine(a![0]!);`, ["1"]);
  await ok(CS, ARR + `Console.WriteLine(a[0]!);`, ["1"]);
  await ok(CS, `string s = "abc"; Console.WriteLine(s.ToString()!);`, ["abc"]);
});

// ---- R31-02 × R31-01：! の直後の添字内範囲は範囲演算子の名指しになる ----
test("B74 XPARSE-A R31-02: a![..2] 等は範囲演算子（..）の名指しで止まる", async () => {
  await ng(CS, ARR + `Console.WriteLine(a![..2].Length);`, RANGE, "未対応");
  await ng(CS, ARR + `Console.WriteLine(a![..].Length);`, RANGE, "未対応");
  await ng(CS, ARR + `Console.WriteLine(a![1..].Length);`, RANGE, "未対応");
  await ng(CS, `string s = "abc"; Console.WriteLine(s![..2]);`, RANGE, "未対応");
  await ng(CS, `List<int> l = new List<int>{1,2,3}; Console.WriteLine(l![..2].Count);`, RANGE, "未対応");
});

// ---- R31-02：実 csc が拒否する形は真因の名指しで止まる（黙った誤受理にしない） ----
test("B74 XPARSE-A R31-02: 拒否形の名指し（CS8715 重複／CS8598 代入先／CS1525 括弧名前）", async () => {
  await ng(CS, ARR + `Console.WriteLine(a!![0]);`, "null 許容接尾辞（!）が重複しています（CS8715）", "SyntaxError");
  await ng(CS, ARR + `Console.WriteLine((a!)![0]);`, "null 許容接尾辞（!）が重複しています（CS8715）", "SyntaxError");
  await ng(CS, ARR + `Console.WriteLine(a! ![0]);`, "null 許容接尾辞（!）が重複しています（CS8715）", "SyntaxError");
  await ng(CS, ARR + `a! = new int[]{7};`, "null 許容接尾辞（!）を付けた式には代入できません（CS8598）", "SyntaxError");
  await ng(CS, ARR + `int x = 1; x! += 1;`, "null 許容接尾辞（!）を付けた式には代入できません（CS8598）", "SyntaxError");
  await ng(CS, ARR + `Console.WriteLine((a)!);`, "括弧で包んだ名前・メンバー参照には null 許容接尾辞（!）は付けられません（CS1525）", "SyntaxError");
  await ng(CS, ARR + `Console.WriteLine((a)![0]);`, "括弧で包んだ名前・メンバー参照には null 許容接尾辞（!）は付けられません（CS1525）", "SyntaxError");
  await ng(CS, ARR + `Console.WriteLine((a.Length)!);`, "括弧で包んだ名前・メンバー参照には null 許容接尾辞（!）は付けられません（CS1525）", "SyntaxError");
  // 括弧形でも実 csc が受理する形（添字結果・二重括弧）は受理する
  await ok(CS, ARR + `Console.WriteLine((a[0])!);`, ["1"]);
  await ok(CS, ARR + `Console.WriteLine(((a))!.Length);`, ["3"]);
});

// ---- 対照：! を含む従来構文と他方言は不変 ----
test("B74 XPARSE-A: 対照（!=／前置 !／?. の従来名指し／他方言）", async () => {
  await ok(CS, ARR + `Console.WriteLine(a != null);`, ["True"]);
  await ok(CS, `bool b = true; Console.WriteLine(!b);`, ["False"]);
  await ok(CS, ARR + `Console.WriteLine(!(a.Length == 1));`, ["True"]);
  // ?. 自体は従来どおり未対応の名指し（! の有無で変わらない）
  await ng(CS, ARR + `Console.WriteLine(a!?.Length);`, "オプショナルチェーン（?.）", "未対応");
  // 文として使えない式の扱いも不変（実 csc も CS0201 で拒否）
  await ng(CS, ARR + `a!;`, "この式は文として使うことはできません", "SyntaxError");
  // 他方言は不変
  await ok("c", `int main() { int a[3] = {1,2,3}; printf("%d", !a[0]); return 0; }`, ["0"]);
  await ok("cpp", `int main() { int a[3] = {1,2,3}; std::cout << !a[0]; return 0; }`, ["0"]);
  await ok("javascript", `let a = [1,2,3]; console.log(!a[0]);`, ["false"]);
});
