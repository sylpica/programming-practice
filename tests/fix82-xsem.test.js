// B82-XSEM（修正バッチ82・XSEM レーン）
// F7 送り欠陥 VGCS-F7-01〜03 と xsem 残差（char 表示）の是正。
// 期待挙動は全件、実 Roslyn csc 8.0.428（~/dotnet）で実測した
// （F7 証跡 cases-f7 の csc 突合＋本バッチ追加17ケースの新規実測）。
// (1) VGCS-F7-01：indexer ++/-- の sub-int 境界折り返しなし（13セル）。
//   格納時のキャストバック（csIncDecStoredValue）を List 引継ぎ
//   格納と Dictionary 格納へ接続（複合代入は従来から一致）。
// (2) VGCS-F7-02：List 要素への TimeSpan／DateTime 複合代入の虚偽
//   拒否（5セル）。List の複合代入経路に TS／DT の受理形を接続。
// (3) VGCS-F7-03：TimeSpan 乗除二項式右辺のセッター誤停止（7セル）
//   ＋ List<TimeSpan> の *=／/= 虚偽拒否（2セル）。exprStaticType の
//   二項式に TS×数値＝TS／TS÷数値＝TS／TS÷TS＝double を接続し、
//   複合代入側は (2) と同じ接続で受理する。実測の境界：TS×decimal
//   は CS0019、TS×TS は CS0019、TS への += int は CS0019、
//   DateTime への *= は CS0019（いずれも停止）。同機構の隣接是正：
//   List<TimeSpan> への /= TimeSpan は結果が double で実 csc
//   CS0029 のところ、従来は double が無言格納されていた（読み戻し
//   で .Days を使う形でのみ停止に見えていた）ため CS0029 で止める。
// (4) xsem 残差：List／Dictionary の char ++/-- 後読み戻し表示の
//   誤り（5セル）。(1) と同じキャストバックで文字へ戻す。
// 保持境界は不変更：F4 格子 116/118（保持 UC-XF3-XSEM-01 の2セル）、
// 変換170＝154＋保持16（Y2 受理6＋D3 ピン保持10）、++/-- 80/80、
// List セッター 56/56、SB 複合代入 90/90（本バッチで全数再突合済み）。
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
const okOut = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outsOf(r), expected, `${id}: ${code}`);
};
const ng = async (id, code) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";

// ---- 1. VGCS-F7-01：indexer ++/-- の sub-int 境界折り返し（13セル） ----
test("B82-1: List／Dictionary の sub-int ++/-- が境界で折り返す", async () => {
  await okOut(CS, HEAD + "List<ushort> l = new List<ushort> { 65535 }; l[0]++; Console.WriteLine(l[0]);", ["0"]);
  await okOut(CS, HEAD + "List<ushort> l = new List<ushort> { 0 }; l[0]--; Console.WriteLine(l[0]);", ["65535"]);
  await okOut(CS, HEAD + "List<ushort> l = new List<ushort> { 65535 }; ++l[0]; Console.WriteLine(l[0]);", ["0"]);
  await okOut(CS, HEAD + "List<byte> l = new List<byte> { 255 }; l[0]++; Console.WriteLine(l[0]);", ["0"]);
  await okOut(CS, HEAD + "List<byte> l = new List<byte> { 0 }; l[0]--; Console.WriteLine(l[0]);", ["255"]);
  await okOut(CS, HEAD + "List<sbyte> l = new List<sbyte> { 127 }; l[0]++; Console.WriteLine(l[0]);", ["-128"]);
  await okOut(CS, HEAD + "List<sbyte> l = new List<sbyte> { -128 }; l[0]--; Console.WriteLine(l[0]);", ["127"]);
  await okOut(CS, HEAD + "List<short> l = new List<short> { 32767 }; l[0]++; Console.WriteLine(l[0]);", ["-32768"]);
  await okOut(CS, HEAD + "List<short> l = new List<short> { -32768 }; l[0]--; Console.WriteLine(l[0]);", ["32767"]);
  await okOut(CS, HEAD + 'Dictionary<string, ushort> d = new Dictionary<string, ushort> { ["k"] = 65535 }; d["k"]++; Console.WriteLine(d["k"]);', ["0"]);
  await okOut(CS, HEAD + 'Dictionary<string, byte> d = new Dictionary<string, byte> { ["k"] = 255 }; d["k"]++; Console.WriteLine(d["k"]);', ["0"]);
  await okOut(CS, HEAD + 'Dictionary<string, sbyte> d = new Dictionary<string, sbyte> { ["k"] = 127 }; ++d["k"]; Console.WriteLine(d["k"]);', ["-128"]);
  await okOut(CS, HEAD + 'Dictionary<string, short> d = new Dictionary<string, short> { ["k"] = -32768 }; d["k"]--; Console.WriteLine(d["k"]);', ["32767"]);
  // 一般形（実 csc 実測）：式位置の後置は旧値、前置は折り返し後の値
  await okOut(CS, HEAD + "List<ushort> l = new List<ushort> { 65535 }; Console.WriteLine(l[0]++); Console.WriteLine(l[0]);", ["65535", "0"]);
  await okOut(CS, HEAD + "List<byte> l = new List<byte> { 255 }; Console.WriteLine(++l[0]);", ["0"]);
  await okOut(CS, HEAD + 'Dictionary<string, sbyte> d = new Dictionary<string, sbyte> { ["k"] = -128 }; --d["k"]; Console.WriteLine(d["k"]);', ["127"]);
  // 対照（従来から一致）：自己代入・範囲内値・int／uint 境界・複合代入
  await okOut(CS, HEAD + "List<ushort> l = new List<ushort> { 65535 }; l[0] = l[0]++; Console.WriteLine(l[0]);", ["65535"]);
  await okOut(CS, HEAD + "List<byte> l = new List<byte> { 100 }; l[0]++; Console.WriteLine(l[0]);", ["101"]);
  await okOut(CS, HEAD + "List<int> l = new List<int> { 2147483647 }; l[0]++; Console.WriteLine(l[0]);", ["-2147483648"]);
  await okOut(CS, HEAD + "List<uint> l = new List<uint> { 4294967295 }; l[0]++; Console.WriteLine(l[0]);", ["0"]);
  await okOut(CS, HEAD + "List<ushort> l = new List<ushort> { 65530 }; l[0] += 10; Console.WriteLine(l[0]);", ["4"]);
});

// ---- 2. VGCS-F7-02：List 要素への TimeSpan／DateTime 複合代入 ----
test("B82-2: List<TimeSpan>／<DateTime> の複合代入が受理される", async () => {
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.FromDays(1) }; l[0] += TimeSpan.FromDays(1); Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.FromDays(3) }; l[0] -= TimeSpan.FromDays(1); Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "List<DateTime> l = new List<DateTime> { DateTime.MinValue.AddDays(10) }; l[0] += TimeSpan.FromDays(2); Console.WriteLine(l[0].Day);", ["13"]);
  await okOut(CS, HEAD + "List<DateTime> l = new List<DateTime> { DateTime.MinValue.AddDays(10) }; l[0] -= TimeSpan.FromDays(2); Console.WriteLine(l[0].Day);", ["9"]);
  await okOut(CS, HEAD + "TimeSpan t = TimeSpan.FromDays(1); List<TimeSpan> l = new List<TimeSpan> { t }; l[0] += t; Console.WriteLine(l[0].Days);", ["2"]);
  // 対照（従来から一致）：Dictionary／配列／ローカル
  await okOut(CS, HEAD + 'Dictionary<string, TimeSpan> d = new Dictionary<string, TimeSpan> { ["k"] = TimeSpan.FromDays(1) }; d["k"] += TimeSpan.FromDays(1); Console.WriteLine(d["k"].Days);', ["2"]);
  await okOut(CS, HEAD + "TimeSpan[] a = new TimeSpan[] { TimeSpan.FromDays(1) }; a[0] += TimeSpan.FromDays(1); Console.WriteLine(a[0].Days);", ["2"]);
  // 対照：受理形でない複合代入は停止する（実 csc CS0019）
  await ng(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.FromDays(1) }; l[0] += 5;");
  await ng(CS, HEAD + "List<DateTime> l = new List<DateTime> { DateTime.MinValue }; l[0] += DateTime.MinValue;");
  await ng(CS, HEAD + "List<DateTime> l = new List<DateTime> { DateTime.MinValue }; l[0] *= 2;");
});

// ---- 3. VGCS-F7-03：TimeSpan 乗除二項式右辺のセッター＋複合代入 ----
test("B82-3: TimeSpan 乗除の二項式右辺がセッター全表面で受理される", async () => {
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = TimeSpan.FromDays(1) * 2; Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = TimeSpan.FromDays(4) / 2; Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + 'Dictionary<string, TimeSpan> d = new Dictionary<string, TimeSpan> { ["k"] = TimeSpan.Zero }; d["k"] = TimeSpan.FromDays(1) * 2; Console.WriteLine(d["k"].Days);', ["2"]);
  await okOut(CS, HEAD + "TimeSpan[] a = new TimeSpan[] { TimeSpan.Zero }; a[0] = TimeSpan.FromDays(1) * 2; Console.WriteLine(a[0].Days);", ["2"]);
  await okOut(CS, HEAD + "TimeSpan t = TimeSpan.FromDays(1); List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = t * 2; Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "TimeSpan t = TimeSpan.FromDays(4); List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = t / 2.0; Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = 2 * TimeSpan.FromDays(1); Console.WriteLine(l[0].Days);", ["2"]);
  // 内包セル：List<TimeSpan> の *=／ /=
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.FromDays(1) }; l[0] *= 2; Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.FromDays(4) }; l[0] /= 2; Console.WriteLine(l[0].Days);", ["2"]);
  // 一般形（実 csc 実測）：long／float 乗数、TimeSpan÷TimeSpan＝double
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = TimeSpan.FromDays(1) * 2L; Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = TimeSpan.FromDays(1) * 2f; Console.WriteLine(l[0].Days);", ["2"]);
  await okOut(CS, HEAD + "List<double> l = new List<double> { 0 }; l[0] = TimeSpan.FromDays(4) / TimeSpan.FromDays(2); Console.WriteLine(l[0]);", ["2"]);
  // 対照：演算子が無い形は停止する（実 csc CS0019／CS0029）
  await ng(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = TimeSpan.FromDays(1) * 2m;");
  await ng(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.Zero }; l[0] = TimeSpan.FromDays(1) * TimeSpan.FromDays(2);");
  await ng(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.FromDays(4) }; l[0] /= TimeSpan.FromDays(2);");
  // 対照：加減の二項式右辺（バッチ81 N4）は不変
  await okOut(CS, HEAD + "List<TimeSpan> l = new List<TimeSpan> { TimeSpan.FromDays(1) }; l[0] = TimeSpan.FromDays(1) + TimeSpan.FromDays(1); Console.WriteLine(l[0].Days);", ["2"]);
});

// ---- 4. xsem 残差：char ++/-- 後の読み戻し表示 ----
test("B82-4: List／Dictionary の char ++/-- 後の読み戻しが文字になる", async () => {
  await okOut(CS, HEAD + "List<char> l = new List<char> { 'a' }; l[0]++; Console.WriteLine(l[0]);", ["b"]);
  await okOut(CS, HEAD + "List<char> l = new List<char> { 'a' }; ++l[0]; Console.WriteLine(l[0]);", ["b"]);
  await okOut(CS, HEAD + "List<char> l = new List<char> { 'a' }; l[0]--; Console.WriteLine(l[0]);", ["`"]);
  await okOut(CS, HEAD + 'Dictionary<string, char> d = new Dictionary<string, char> { ["k"] = \'a\' }; d["k"]++; Console.WriteLine(d["k"]);', ["b"]);
  await okOut(CS, HEAD + "StringBuilder sb = new StringBuilder(); List<char> l = new List<char> { 'a' }; l[0]++; sb.Append(l[0]); Console.WriteLine(sb.ToString());", ["b"]);
  // 一般形（実 csc 実測）：Dictionary の --、StringBuilder への追加
  await okOut(CS, HEAD + 'Dictionary<string, char> d = new Dictionary<string, char> { ["k"] = \'a\' }; d["k"]--; Console.WriteLine(d["k"]);', ["`"]);
  await okOut(CS, HEAD + 'Dictionary<string, char> d = new Dictionary<string, char> { ["k"] = \'a\' }; d["k"]++; StringBuilder sb = new StringBuilder(); sb.Append(d["k"]); Console.WriteLine(sb.ToString());', ["b"]);
  // 対照（従来から一致）：配列／ローカル／式位置の直接出力／複合代入／自己代入
  await okOut(CS, HEAD + "char[] a = new char[] { 'a' }; a[0]++; Console.WriteLine(a[0]);", ["b"]);
  await okOut(CS, HEAD + "char x = 'a'; x++; Console.WriteLine(x);", ["b"]);
  await okOut(CS, HEAD + "List<char> l = new List<char> { 'a' }; Console.WriteLine(l[0]++);", ["a"]);
  await okOut(CS, HEAD + "List<char> l = new List<char> { 'a' }; l[0] += (char)1; Console.WriteLine(l[0]);", ["b"]);
  await okOut(CS, HEAD + "List<char> l = new List<char> { 'a' }; l[0] = l[0]++; Console.WriteLine(l[0]);", ["a"]);
});
