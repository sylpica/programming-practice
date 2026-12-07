// B71-XSEM（修正バッチ71・横断意味論レーン）
// 第27試行（conv-r28）の XSEM 所見への是正の回帰テスト：
//   XSEM-R28-01（P3）：fix70 の「一覧一致の機械検証」は静的側のみ
//     実装との突合せを行い、インスタンス側は正本表自身との自己整合
//     しか検証していなかった。そのため正本表からの整合的な削除
//     （VOID_INSTANCE_METHODS と VOID_INSTANCE_COUNTS の双方から
//     Queue／Stack の TrimExcess を削除する変異 M4）が関連テスト
//     133件を全て通過し、値の捏造が再発した。本ファイルは、正本表
//     の内容そのものを実 csc リフレクション由来の独立リストと
//     全数突合する完全性検証を追加する。
//   UC-XSEM-R28-01（候補→確定分を是正）：VOID_INSTANCE_COUNTS の
//     CopyTo 個数が実 csc と不一致だった（List は実在形 [1,2,4] に
//     対し表 [1,2,3]、HashSet は実在形 [1,2,3] に対し表 [1,2]）。
//     あわせて本バッチの独立再測定で、Dictionary.TrimExcess の
//     実在形が [0,1]（TrimExcess(int)）であることも確定した。従来
//     の表 [0] では Console.WriteLine(dd.TrimExcess(5)) が値位置で
//     受理され空文字列が出力されていた（実 csc は CS1503）ため、
//     この3件は製品側の個数表を実在形へ是正し、行動テストで固定
//     する。残りの個数差（Dictionary.Add の 1 引数 KeyValuePair 形、
//     Dictionary.CopyTo）はアプリ側の実装・宣言に由来する例外と
//     して独立リスト側に明記し、実在形とは区別して固定する。
// 独立リストの出典：dotnet SDK 8.0.428 のリフレクション全数列挙
// （対象型の public void メソッドを DeclaredOnly で列挙し、継承分
// でも新規名が無いことを確認。プロパティのセッタは IsSpecialName
// で除外）。実在するがアプリのモデル外として除外したもの：
// HashSet／Dictionary の GetObjectData／OnDeserialization
// （シリアライズ系。fix70 監査 §2 の裁定と同じ線引き）。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import {
  VOID_INSTANCE_METHODS,
  VOID_INSTANCE_COUNTS,
  VOID_STATIC_METHODS,
  VOID_ARRAY_INSTANCE_METHODS,
  UNKNOWN_RECEIVER_VOID_METHODS,
} from "../js/types/csharp/advanced-engine.js";

const SRC = readFileSync(new URL("../js/types/csharp/advanced-engine.js", import.meta.url), "utf8");
const slice = (from, to) => {
  const a = SRC.indexOf(from);
  assert.ok(a >= 0, `ソース抽出の起点が見つからない: ${from}`);
  const b = SRC.indexOf(to, a);
  assert.ok(b > a, `ソース抽出の終点が見つからない: ${to}`);
  return SRC.slice(a, b);
};
const caseLabels = (text) => [...text.matchAll(/case "([A-Za-z]+)":/g)].map((m) => m[1]);
const sorted = (a) => [...a].sort();

// ---- 独立リスト（実 csc リフレクション由来。正本表からは導出しない） ----
// 型ごとの public void インスタンスメソッド名（モデル外のシリアライズ系を除く）。
const REAL_VOID_INSTANCE = {
  List: ["Add", "AddRange", "Insert", "InsertRange", "RemoveAt", "RemoveRange", "Reverse", "Sort", "Clear", "CopyTo", "TrimExcess", "ForEach"],
  HashSet: ["Clear", "CopyTo", "TrimExcess", "UnionWith", "IntersectWith", "ExceptWith", "SymmetricExceptWith"],
  Queue: ["Enqueue", "Clear", "CopyTo", "TrimExcess"],
  Stack: ["Push", "Clear", "CopyTo", "TrimExcess"],
  Dictionary: ["Add", "Clear", "TrimExcess"],
};
// 型ごとの実在引数個数（オーバーロードのパラメータ数の集合）。
const REAL_VOID_COUNTS = {
  List: { Add: [1], AddRange: [1], Insert: [2], InsertRange: [2], RemoveAt: [1], RemoveRange: [2], Reverse: [0, 2], Sort: [0, 1, 3], Clear: [0], CopyTo: [1, 2, 4], TrimExcess: [0], ForEach: [1] },
  HashSet: { Clear: [0], CopyTo: [1, 2, 3], TrimExcess: [0], UnionWith: [1], IntersectWith: [1], ExceptWith: [1], SymmetricExceptWith: [1] },
  Queue: { Enqueue: [1], Clear: [0], CopyTo: [2], TrimExcess: [0] },
  Stack: { Push: [1], Clear: [0], CopyTo: [2], TrimExcess: [0] },
  Dictionary: { Add: [2], Clear: [0], TrimExcess: [0, 1] },
};
// アプリ側の例外（実 public 形には無いが、アプリの実装・宣言として
// 正本表に含めることが確定している分）。ここに無い差異は全て不一致
// として失敗させる。
//   Dictionary.CopyTo：実 public 形は無い（明示的インターフェース
//     実装 ICollection.CopyTo は 2 引数）。アプリは void 宣言として
//     正本表に含め、個数表では [1] とする（具体側ハンドラは未実装で
//     文位置でも停止するため、受理は発生しない）。
//   Dictionary.Add の個数 1：アプリの dictInstance が KeyValuePair
//     1 引数形を実装しているための追加分（実 public Add は [2]）。
const APP_ONLY_METHODS = { Dictionary: ["CopyTo"] };
const APP_ONLY_COUNTS = { Dictionary: { Add: [1], CopyTo: [1] } };

const HANDLER_SEGMENTS = {
  List: ["function listInstance", "function hashSetInstance"],
  HashSet: ["function hashSetInstance", "function queueInstance"],
  Queue: ["function queueInstance", "function stackInstance"],
  Stack: ["function stackInstance", "function dictInstance"],
  Dictionary: ["function dictInstance", "function sbInstance"],
};

// ---- 完全性検証：名前 ----

test("完全性: VOID_INSTANCE_METHODS は実 csc 独立リストとアプリ例外の和に完全一致", () => {
  assert.deepEqual(sorted(Object.keys(VOID_INSTANCE_METHODS)), sorted(Object.keys(REAL_VOID_INSTANCE)));
  for (const [type, real] of Object.entries(REAL_VOID_INSTANCE)) {
    const expected = [...real, ...(APP_ONLY_METHODS[type] || [])];
    assert.deepEqual(sorted(VOID_INSTANCE_METHODS[type]), sorted(expected), `${type} の正本表が独立リストと不一致（欠落・過剰のいずれも、正本表からの整合的削除を含む）`);
  }
});

test("完全性: インスタンス各ハンドラの実装済み case と実 void の積集合が正本表に一致", () => {
  for (const [type, [from, to]] of Object.entries(HANDLER_SEGMENTS)) {
    const implemented = new Set(caseLabels(slice(from, to)));
    const expected = REAL_VOID_INSTANCE[type].filter((m) => implemented.has(m));
    // 前提：モデル対象の実 void は全てハンドラに実装済みであること。
    // 実装済みでない実 void があれば、積集合でなくこの前提で落とす。
    assert.deepEqual(sorted(expected), sorted(REAL_VOID_INSTANCE[type]), `${type} の実 void のうちハンドラ未実装がある`);
    const tableSide = VOID_INSTANCE_METHODS[type].filter((m) => !(APP_ONLY_METHODS[type] || []).includes(m));
    assert.deepEqual(sorted(tableSide), sorted(expected), `${type} の正本表が「実装済み∩実 void」と不一致`);
  }
});

// ---- 完全性検証：個数 ----

test("完全性: VOID_INSTANCE_COUNTS は実 csc 独立リストの実在個数とアプリ例外の和に完全一致", () => {
  for (const [type, realCounts] of Object.entries(REAL_VOID_COUNTS)) {
    const methods = new Set([...Object.keys(realCounts), ...Object.keys(APP_ONLY_COUNTS[type] || {})]);
    assert.deepEqual(sorted(Object.keys(VOID_INSTANCE_COUNTS[type] || {})), sorted(methods), `${type} の個数表のキー集合が独立リストと不一致`);
    for (const m of methods) {
      const expected = [...new Set([...(realCounts[m] || []), ...(APP_ONLY_COUNTS[type]?.[m] || [])])].sort((a, b) => a - b);
      assert.deepEqual([...VOID_INSTANCE_COUNTS[type][m]].sort((a, b) => a - b), expected, `${type}.${m} の個数が実在形と不一致`);
    }
  }
});

// ---- 完全性検証：静的側・配列インスタンス側も直接突合する ----

test("完全性: VOID_STATIC_METHODS は独立リストに完全一致（実装抽出との自己整合にしない）", () => {
  assert.deepEqual(sorted(VOID_STATIC_METHODS.Array), sorted(["Sort", "Reverse", "Clear", "Copy", "Resize", "ForEach"]));
  assert.deepEqual(sorted(VOID_STATIC_METHODS.Console), sorted(["WriteLine", "Write"]));
  // 前提の再確認：独立リストは静的ハンドラの実装済み case に含まれる。
  const arrImpl = new Set(caseLabels(slice("function staticArray", "// ================= コレクション表現")));
  for (const m of VOID_STATIC_METHODS.Array) assert.ok(arrImpl.has(m) || m === "ForEach", `Array.${m} が staticArray に無い`);
  const conImpl = new Set(caseLabels(slice("function staticConsole", "function staticConvert")));
  for (const m of VOID_STATIC_METHODS.Console) assert.ok(conImpl.has(m), `Console.${m} が staticConsole に無い`);
});

test("完全性: VOID_ARRAY_INSTANCE_METHODS は arrayInstance 実装済み case と実 void の積集合に一致", () => {
  const implemented = new Set(caseLabels(slice("function arrayInstance", "function listInstance")));
  // 実 csc の配列インスタンス void（継承分を含む）：CopyTo／SetValue／Initialize。
  // Initialize はアプリ未実装（文位置でも均一停止）のため積集合には入らない。
  const realVoid = ["CopyTo", "SetValue", "Initialize"];
  assert.deepEqual(sorted(VOID_ARRAY_INSTANCE_METHODS), sorted(realVoid.filter((m) => implemented.has(m))));
  assert.deepEqual(sorted(VOID_ARRAY_INSTANCE_METHODS), sorted(["CopyTo", "SetValue"]));
});

test("完全性: string レシーバの void 判定（CopyTo ハードコード分岐）が advancedIsVoidCall に残っている", () => {
  const seg = slice("export function advancedIsVoidCall", "// === 修正バッチ66");
  assert.ok(seg.includes('rts === "string"') && seg.includes('method === "CopyTo"'), "string.CopyTo の void 判定分岐が見つからない");
});

// ---- 完全性検証：__unkColl ハンドラのフィルタ除外集合の固定（変異 M6 対策） ----

test("完全性: __unkColl ハンドラの正本表フィルタの除外集合は固定どおり", () => {
  const expectedExclusions = {
    List: ["Clear"],
    HashSet: ["Clear"],
    Queue: ["Clear"],
    Stack: ["Clear"],
    Dictionary: ["Add", "Clear"],
  };
  for (const [type, expected] of Object.entries(expectedExclusions)) {
    const re = new RegExp(`VOID_INSTANCE_METHODS\\.${type}\\.filter\\(\\(m\\) => ([^)]*)\\)`);
    const m = SRC.match(re);
    assert.ok(m, `${type} の __unkColl ハンドラの正本表フィルタが見つからない`);
    const excluded = [...m[1].matchAll(/"([A-Za-z]+)"/g)].map((x) => x[1]);
    assert.deepEqual(sorted(excluded), sorted(expected), `${type} のフィルタ除外集合が固定と不一致（除外の追加は正本表の部分的削除と同じ効果を持つ）`);
  }
});

test("完全性: 委譲側一覧は完全性検証済みの正本表からの導出のままである", () => {
  const expected = new Set([
    ...Object.values(VOID_INSTANCE_METHODS).flat(),
    ...VOID_ARRAY_INSTANCE_METHODS,
    "Append", "AppendLine",
  ]);
  assert.deepEqual(sorted(UNKNOWN_RECEIVER_VOID_METHODS), sorted(expected));
});

// ---- 行動テスト：個数是正と M4 表面の固定 ----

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
async function run(code) {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults));
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const ng = async (code, msgPart) => {
  const r = await run(code);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code} outs=${JSON.stringify(outs(r))}`);
  if (msgPart) assert.ok(e.message.includes(msgPart), `${code} => ${e.message} (期待部分: ${msgPart})`);
};
const ok = async (code, expected) => {
  const r = await run(code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, code);
};
const VOID = "の結果は値として使えません";
const P = `List<int> l = new List<int>{2,1}; HashSet<int> h = new HashSet<int>{7}; Queue<int> q = new Queue<int>(); Stack<int> st = new Stack<int>(); Dictionary<string,int> dd = new Dictionary<string,int>{{"a",1}}; int[] d = new int[4]; q.Enqueue(3); st.Push(4); `;

// UC-XSEM-R28-01 確定分：実在形の値位置は void 文言で止まる。
test("R28-01確定: List.CopyTo 4引数形（実在 void）の値位置は void で停止", () => ng(P + `Console.WriteLine(l.CopyTo(0, d, 0, 1));`, VOID));
test("R28-01確定: HashSet.CopyTo 3引数形（実在 void）の値位置は void で停止", () => ng(P + `Console.WriteLine(h.CopyTo(d, 0, 1));`, VOID));
test("R28-01確定: Dictionary.TrimExcess(int)（実在 void）の値位置は void で停止（従来は空文字列を捏造）", () => ng(P + `Console.WriteLine(dd.TrimExcess(5));`, VOID));
// 実在しない形は void ではなく従来経路（個数・未対応）で止まる。
test("R28-01確定: List.CopyTo 3引数形（実在せず CS7036）は値位置でも停止する", () => ng(P + `Console.WriteLine(l.CopyTo(d, 0, 1));`));
// 文位置の正当形は従来どおり受理される。
test("R28-01確定: Dictionary.TrimExcess(int) の文位置は受理される", () => ok(P + `dd.TrimExcess(5); Console.WriteLine(dd.Count);`, ["1"]));
test("R28-01確定: List.CopyTo 2引数形の文位置は受理される", () => ok(P + `l.CopyTo(d, 0); Console.WriteLine(d[0]);`, ["2"]));
// M4 の再発表面：Queue／Stack の TrimExcess の値位置（両表から落ちれば捏造が再発する表面）。
test("M4表面: Queue.TrimExcess の値位置は void で停止", () => ng(P + `Console.WriteLine(q.TrimExcess());`, VOID));
test("M4表面: Queue.TrimExcess の eq-null は void で停止", () => ng(P + `Console.WriteLine(q.TrimExcess() == null);`, VOID));
test("M4表面: Stack.TrimExcess の値位置は void で停止", () => ng(P + `Console.WriteLine(st.TrimExcess());`, VOID));
test("M4表面: Stack.TrimExcess のコレクション初期化子位置は void で停止", () => ng(P + `List<object> lo = new List<object>{ st.TrimExcess() };`, VOID));
test("M4表面: Queue／Stack.TrimExcess の文位置は受理される", () => ok(P + `q.TrimExcess(); st.TrimExcess(); Console.WriteLine(q.Count + st.Count);`, ["2"]));
