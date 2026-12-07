// B72-XSEM（修正バッチ72・個数表クラスタレーン）
// 第28試行（conv-r29）の個数表クラスタ欠陥5件への是正の回帰テスト：
//   (1) XSEM-R29-01＝G05-R29-01＝G03-R29-02（P2）：個数不一致形で
//       advancedIsVoidCall が判定を譲るのに、譲り先の具体側ハンドラ
//       （Clear／TrimExcess）が個数を検証せず、不一致形が文位置で
//       実行され値位置で void 捏造（空文字列等）になっていた。
//       → 全5コレクションの Clear／TrimExcess（__unkColl 分岐含む）
//       で正本 VOID_INSTANCE_COUNTS による検証を追加。未確定側の
//       validateUnknownCollCall も同表から機械的に個数を引く。
//   (2) XSEM-R29-02＝G03-R29-01（P2）：UNKNOWN_COLL_METHODS の個数
//       誤り（List.BinarySearch [1,2,3]／List.CopyTo [1,2,3]／
//       HashSet.CopyTo [1,2]／List.TrueForAll "min1"／Array.GetValue
//       "min1"／Array.SetValue "min2"）。→ 実在形へ是正し、CopyTo 行
//       は VOID 正本表から機械導出する。UC-XSEM-R29-01 の確定分
//       （ReadOnlyCollection.IndexOf [1,2,3]→[1]、CopyTo [1,2,3]→[2]）
//       も同表で是正した。
//   (3) XSEM-R29-03（P3）：UNKNOWN_COLL_METHODS に機械的完全性検証
//       が一切なく、drastic な変異が関連テスト77件を全通過した。
//       → 本ファイルが表の内容そのものを実 csc リフレクション由来
//       の独立リストと全数突合する（fix71 の VOID 表検証と同作法）。
//   (4) XSEM-R29-04（P2）：具体レシーバの非 void メソッドの個数
//       無検証（ToArray(1)／RemoveAll 2述語／TrueForAll 2述語が実
//       結果付きで受理）。→ 個数検証を追加。同機構の隣接表面
//       （Exists／Find／FindAll／ConvertAll／ForEach の2引数形、
//       HashSet.RemoveWhere の2述語形。いずれも実 csc CS1501 を
//       バッチ72で実測）も同じく検証する。
//   (5) G05-R29-03（P3）：Dictionary.TrimExcess(capacity) の値域
//       未検証。→ capacity < 0 または capacity < Count で
//       ArgumentOutOfRangeException（実 .NET 8.0.428 実走で境界を
//       実測：Count=1 で -1／0 が送出、1／5 は成功、Count=0 で
//       0 は成功）。
// 独立リストの出典：dotnet SDK 8.0.428 のリフレクション全数列挙
// （対象8型の public インスタンスメソッドを IsSpecialName 除外で
// 列挙し、名前ごとにパラメータ数の集合を集計。バッチ72で実測）。
// 実在するがアプリのモデル外として独立リスト側で除外・読み替え
// たもの（理由は各所に明記）：シリアライズ系（GetObjectData／
// OnDeserialization）、GetEnumerator／GetType／GetHashCode／
// ToString／Equals（特殊経路で処理され本表の対象外。ただし
// StringBuilder／Array の Equals は従来から表に在るため実在形で
// 含める）、List.Slice／List・HashSet・Queue・Stack の
// EnsureCapacity（具体側も未実装で均一停止）、Array.GetLongLength
// ／Array.Initialize、StringBuilder.AppendLine の2引数形（補間
// ハンドラ形）と CopyTo の3引数形（Span 形。いずれも具体側は
// 汎用停止のため表では従来値を正とする）、Dictionary の
// GetValueOrDefault（拡張メソッド由来 [1,2]、アプリが受理する
// 形として保持）と Contains（明示的インターフェース実装の
// KeyValuePair 形 [1]）と Add の1引数（KeyValuePair 形。fix71 の
// アプリ例外と同じ）。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import {
  VOID_INSTANCE_COUNTS,
  UNKNOWN_COLL_METHODS,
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
const sortedNums = (a) => [...a].sort((x, y) => x - y);

// ---- 独立リスト（実 csc リフレクション由来。正本表からは導出しない） ----
// UNKNOWN_COLL_METHODS のあるべき内容そのもの。キー集合・個数の
// いずれの差異（欠落・過剰・個数変更）も失敗させる。
const EXPECTED_UNKNOWN_COLL = {
  List: { Add: [1], AddRange: [1], Insert: [2], InsertRange: [2], Remove: [1], RemoveAt: [1], RemoveRange: [2], RemoveAll: [1], BinarySearch: [1, 2, 4], IndexOf: [1, 2, 3], LastIndexOf: [1, 2, 3], GetRange: [2], Exists: [1], Find: [1], FindAll: [1], FindIndex: [1, 2, 3], FindLast: [1], FindLastIndex: [1, 2, 3], ForEach: [1], ConvertAll: [1], AsReadOnly: [0], TrueForAll: [1], Sort: [0, 1, 3], Reverse: [0, 2], CopyTo: [1, 2, 4], ToArray: [0] },
  HashSet: { Add: [1], Remove: [1], RemoveWhere: [1], UnionWith: [1], IntersectWith: [1], ExceptWith: [1], SymmetricExceptWith: [1], IsSubsetOf: [1], IsProperSubsetOf: [1], IsSupersetOf: [1], IsProperSupersetOf: [1], Overlaps: [1], SetEquals: [1], CopyTo: [1, 2, 3], TryGetValue: [2] },
  Queue: { Enqueue: [1], Dequeue: [0], Peek: [0], TryDequeue: [1], TryPeek: [1], CopyTo: [2], ToArray: [0] },
  Stack: { Push: [1], Pop: [0], Peek: [0], TryPop: [1], TryPeek: [1], CopyTo: [2], ToArray: [0] },
  Dictionary: { Add: [1, 2], ContainsKey: [1], ContainsValue: [1], Contains: [1], Remove: [1, 2], TryAdd: [2], TryGetValue: [2], GetValueOrDefault: [1, 2], EnsureCapacity: [1] },
  ReadOnlyCollection: { IndexOf: [1], Contains: [1], CopyTo: [2] },
  Array: { Clone: [0], CopyTo: [2], GetLength: [1], GetUpperBound: [1], GetLowerBound: [1], GetValue: [1, 2, 3], SetValue: [2, 3, 4] },
  StringBuilder: { Append: [1, 2, 3], AppendLine: [0, 1], AppendJoin: [2], Insert: [2, 3, 4], Remove: [2], Replace: [2, 4], Clear: [0], CopyTo: [4], ToString: [0, 2], EnsureCapacity: [1], Equals: [1] },
};

// ---- 完全性検証：UNKNOWN_COLL_METHODS（XSEM-R29-03 への是正） ----

test("完全性: UNKNOWN_COLL_METHODS は実 csc 独立リストに完全一致（種別・メソッド・個数）", () => {
  assert.deepEqual(sorted(Object.keys(UNKNOWN_COLL_METHODS)), sorted(Object.keys(EXPECTED_UNKNOWN_COLL)), "種別集合が独立リストと不一致");
  for (const [kind, methods] of Object.entries(EXPECTED_UNKNOWN_COLL)) {
    assert.deepEqual(sorted(Object.keys(UNKNOWN_COLL_METHODS[kind] || {})), sorted(Object.keys(methods)), `${kind} のメソッド集合が独立リストと不一致（行の欠落・過剰のいずれも、整合的な削除を含む）`);
    for (const [m, counts] of Object.entries(methods)) {
      assert.deepEqual(sortedNums(UNKNOWN_COLL_METHODS[kind][m]), sortedNums(counts), `${kind}.${m} の個数が実在形と不一致`);
    }
  }
});

test("完全性: UNKNOWN_COLL_METHODS の CopyTo 行は VOID 正本表から機械導出されている", () => {
  // 製品側の導出（同一参照）であることと、値が正本表と一致する
  // ことの双方を固定する。正本表側の個数そのものは fix71 の独立
  // リスト検証が担保し、本テストの独立リストとも一致する。
  for (const kind of ["List", "HashSet", "Queue", "Stack"]) {
    assert.equal(UNKNOWN_COLL_METHODS[kind].CopyTo, VOID_INSTANCE_COUNTS[kind].CopyTo, `${kind}.CopyTo が正本表からの導出でない（手列挙に戻っている）`);
    assert.deepEqual(sortedNums(UNKNOWN_COLL_METHODS[kind].CopyTo), sortedNums(EXPECTED_UNKNOWN_COLL[kind].CopyTo), `${kind}.CopyTo の値が独立リストと不一致`);
  }
});

test("完全性: UNKNOWN_COLL_METHODS の各行は具体ハンドラに実装済み case を持つ（例外1件を除く）", () => {
  const segments = {
    List: ["function listInstance", "function hashSetInstance"],
    HashSet: ["function hashSetInstance", "function queueInstance"],
    Queue: ["function queueInstance", "function stackInstance"],
    Stack: ["function stackInstance", "function dictInstance"],
    Dictionary: ["function dictInstance", "function sbInstance"],
    Array: ["function arrayInstance", "function listInstance"],
    StringBuilder: ["function sbInstance", "function readOnlyInstance"],
    ReadOnlyCollection: ["function readOnlyInstance", "function dateTimeInstance"],
  };
  // 唯一の例外：Dictionary.Contains は明示的インターフェース実装
  // の KeyValuePair 形であり、dictInstance の switch でなく既定
  // 経路（enumerableCall の Contains）で処理される設計のため、
  // case が無いことを例外として明記する。
  const exceptions = { Dictionary: ["Contains"] };
  for (const [kind, [from, to]] of Object.entries(segments)) {
    const implemented = new Set(caseLabels(slice(from, to)));
    for (const m of Object.keys(UNKNOWN_COLL_METHODS[kind])) {
      if ((exceptions[kind] || []).includes(m)) continue;
      assert.ok(implemented.has(m), `${kind}.${m} が具体ハンドラに実装済み case を持たない（表だけが受理する形になる）`);
    }
  }
});

test("完全性: validateUnknownCollCall の Clear／TrimExcess 検証は正本 VOID 表から導出されている", () => {
  const seg = slice("function validateUnknownCollCall", "// レシーバ種別名");
  assert.ok(seg.includes("VOID_INSTANCE_COUNTS[kind]?.[method]"), "Clear／TrimExcess の個数を正本表から引く分岐が見つからない（無条件受理に戻っている）");
});

// ---- 行動テストの土台（fix71 と同じ作法） ----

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
const P = `List<int> l = new List<int>{2,1}; HashSet<int> hs = new HashSet<int>{7}; Dictionary<string,int> dd = new Dictionary<string,int>{{"a",1}}; Queue<int> q = new Queue<int>(); Stack<int> st = new Stack<int>(); int[] d = new int[4]; q.Enqueue(3); st.Push(4); `;
const U = `int n = int.Parse(Console.ReadLine()); List<int> ul = new List<int>(Enumerable.Range(0, n)); HashSet<int> uhs = new HashSet<int>(Enumerable.Range(0, n)); int[] ua = new int[n]; `;

// ---- (1) R29-01：具体 Clear／TrimExcess の個数不一致形は文・値の両位置で止まる ----

test("R29-01: List.Clear(1) は値位置で止まる（従来は空文字列を捏造）", () => ng(P + `Console.WriteLine(l.Clear(1));`));
test("R29-01: List.Clear(1) は文位置で止まり消去も実行されない", () => ng(P + `l.Clear(1); Console.WriteLine(l.Count);`));
test("R29-01: List.Clear(1) の eq-null／初期化子位置も止まる", async () => {
  await ng(P + `Console.WriteLine(l.Clear(1) == null);`);
  await ng(P + `List<object> lo = new List<object>{ l.Clear(1) }; Console.WriteLine(lo.Count);`);
});
test("R29-01: HashSet.Clear(1,2)／Dictionary.Clear(9)／Stack.Clear(1) は文位置で止まる", async () => {
  await ng(P + `hs.Clear(1, 2); Console.WriteLine(hs.Count);`);
  await ng(P + `dd.Clear(9); Console.WriteLine(dd.Count);`);
  await ng(P + `st.Clear(1); Console.WriteLine(st.Count);`);
});
test("R29-01: TrimExcess の個数不一致形は全5型の値位置で止まる", async () => {
  await ng(P + `Console.WriteLine(l.TrimExcess(1));`);
  await ng(P + `Console.WriteLine(hs.TrimExcess(1));`);
  await ng(P + `Console.WriteLine(q.TrimExcess(1, 2));`);
  await ng(P + `Console.WriteLine(st.TrimExcess(1));`);
  await ng(P + `Console.WriteLine(dd.TrimExcess(1, 2));`);
});
test("R29-01: TrimExcess(5) は Queue／Stack の文位置でも止まる", async () => {
  await ng(P + `q.TrimExcess(5); Console.WriteLine(q.Count);`);
  await ng(P + `st.TrimExcess(5); Console.WriteLine(st.Count);`);
});
test("R29-01対照: Clear()／TrimExcess() の正当形は従来どおり受理される", async () => {
  await ok(P + `l.Clear(); Console.WriteLine(l.Count);`, ["0"]);
  await ok(P + `l.TrimExcess(); Console.WriteLine(l.Count);`, ["2"]);
  await ok(P + `dd.TrimExcess(5); Console.WriteLine(dd.Count);`, ["1"]);
});

// ---- (4) R29-04：具体レシーバの非 void メソッドの個数検証 ----

test("R29-04: ToArray(1) は List／Queue／Stack で止まる（従来は実結果付きで受理）", async () => {
  await ng(P + `Console.WriteLine(l.ToArray(1).Length);`);
  await ng(P + `Console.WriteLine(q.ToArray(1).Length);`);
  await ng(P + `Console.WriteLine(st.ToArray(1).Length);`);
});
test("R29-04: RemoveAll／TrueForAll の2述語形は止まる", async () => {
  await ng(P + `Console.WriteLine(l.RemoveAll(v => v > 0, v => v < 9));`);
  await ng(P + `Console.WriteLine(l.TrueForAll(v => v > 0, v => v < 9));`);
});
test("R29-04拡張: Exists／Find／FindAll／ConvertAll／ForEach／RemoveWhere の2引数形は止まる", async () => {
  await ng(P + `Console.WriteLine(l.Exists(v => v > 0, v => v < 9));`);
  await ng(P + `Console.WriteLine(l.Find(v => v > 0, v => v < 9));`);
  await ng(P + `Console.WriteLine(l.FindAll(v => v > 0, v => v < 9).Count);`);
  await ng(P + `Console.WriteLine(l.ConvertAll(v => v * 2, v => v).Count);`);
  await ng(P + `l.ForEach(v => Console.WriteLine(v), v => Console.WriteLine(v)); Console.WriteLine(9);`);
  await ng(P + `Console.WriteLine(hs.RemoveWhere(v => v > 0, v => v < 9));`);
});
test("R29-04対照: 述語系・ToArray の正当形は実結果を返す", async () => {
  await ok(P + `Console.WriteLine(l.RemoveAll(v => v > 0));`, ["2"]);
  await ok(P + `Console.WriteLine(l.TrueForAll(v => v > 0));`, ["True"]);
  await ok(P + `Console.WriteLine(l.ToArray().Length);`, ["2"]);
  await ok(P + `Console.WriteLine(l.Exists(v => v > 1));`, ["True"]);
  await ok(P + `Console.WriteLine(hs.RemoveWhere(v => v > 6));`, ["1"]);
});

// ---- (5) G05-R29-03：Dictionary.TrimExcess(capacity) の値域 ----

test("G05-R29-03: TrimExcess(-1) と Count=1 での TrimExcess(0) は ArgumentOutOfRange で止まる", async () => {
  await ng(`Dictionary<int,int> d1 = new Dictionary<int,int>(); d1.Add(1,1); d1.TrimExcess(-1); Console.WriteLine(d1.Count);`, "容量が要素数を下回って");
  await ng(`Dictionary<int,int> d1 = new Dictionary<int,int>(); d1.Add(1,1); d1.TrimExcess(0); Console.WriteLine(d1.Count);`, "容量が要素数を下回って");
});
test("G05-R29-03対照: capacity >= Count は受理される（境界含む）", async () => {
  await ok(`Dictionary<int,int> d1 = new Dictionary<int,int>(); d1.Add(1,1); d1.TrimExcess(1); Console.WriteLine(d1.Count);`, ["1"]);
  await ok(`Dictionary<int,int> d1 = new Dictionary<int,int>(); d1.Add(1,1); d1.TrimExcess(5); Console.WriteLine(d1.Count);`, ["1"]);
  await ok(`Dictionary<int,int> d0 = new Dictionary<int,int>(); d0.TrimExcess(0); Console.WriteLine(d0.Count);`, ["0"]);
});

// ---- (2) R29-02：未確定側の個数表是正（受理と停止の反転を含む） ----

test("R29-02: 未確定 List.BinarySearch の3引数形（実在せず）は止まり、4引数形（実在）は受理される", async () => {
  await ng(U + `Console.WriteLine(ul.BinarySearch(1, 0, 1));`);
  await ok(U + `Console.WriteLine(ul.BinarySearch(1, 0, 1, null));`);
});
test("R29-02: 未確定 List.CopyTo の3引数形（実在せず）は止まり、4引数形（実在）は受理される", async () => {
  await ng(U + `ul.CopyTo(ua, 0, 1); Console.WriteLine(9);`);
  await ok(U + `ul.CopyTo(0, ua, 0, 1); Console.WriteLine(9);`, ["9"]);
});
test("R29-02: 未確定 HashSet.CopyTo の3引数形（実在）は受理される", () =>
  ok(U + `uhs.CopyTo(ua, 0, 1); Console.WriteLine(9);`, ["9"]));
test("R29-02: 未確定 Array.GetValue の4引数形は止まり、2引数形は受理される", async () => {
  await ng(U + `Console.WriteLine(ua.GetValue(0, 0, 0, 0));`);
  await ok(U + `Console.WriteLine(ua.GetValue(0, 0));`);
});
test("R29-02: 未確定 Array.SetValue の5引数形は止まり、4引数形は受理される", async () => {
  await ng(U + `ua.SetValue(1, 0, 0, 0, 0); Console.WriteLine(9);`);
  await ok(U + `ua.SetValue(1, 0, 0, 0); Console.WriteLine(9);`, ["9"]);
});
test("R29-02: 未確定 List.TrueForAll の2述語形は止まり、1述語形は受理される", async () => {
  await ng(U + `Console.WriteLine(ul.TrueForAll(v => v > 0, v => v < 9));`);
  await ok(U + `Console.WriteLine(ul.TrueForAll(v => v > 0));`);
});
test("R29-02: 未確定 List.ToArray(1) は止まり、ToArray() は受理される", async () => {
  await ng(U + `Console.WriteLine(ul.ToArray(1).Length);`);
  await ok(U + `Console.WriteLine(ul.ToArray().Length);`);
});

// ---- (1) 未確定側：Clear／TrimExcess も正本表で検証される ----

test("R29-01未確定側: 未確定 List／HashSet の Clear・TrimExcess の個数不一致形は止まる", async () => {
  await ng(U + `ul.Clear(1); Console.WriteLine(9);`);
  await ng(U + `ul.TrimExcess(1); Console.WriteLine(9);`);
  await ng(U + `uhs.Clear(1); Console.WriteLine(9);`);
  await ng(U + `uhs.TrimExcess(1); Console.WriteLine(9);`);
});
test("R29-01未確定側対照: 正当形は受理される", async () => {
  await ok(U + `ul.Clear(); Console.WriteLine(9);`, ["9"]);
  await ok(U + `uhs.TrimExcess(); Console.WriteLine(9);`, ["9"]);
});
