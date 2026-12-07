// B76-CFAM-CS-B（修正バッチ76・集中ラウンド F1 の CFAM-CS 家族
// 個数帰属欠陥4件）
// (1) F1-03：Math の個数不正形が汎用停止に落ちていた（Pow／Sign／
//     Clamp／Sqrt／Floor／Log／Sin 等。バッチ75 の是正は Abs／Max／
//     Min のみ到達）。実在形の外は実 csc の帰属で止める：1引数群の
//     0引数形＝CS7036、超過形＝CS1501、2引数群の不足＝CS7036。
//     Round の 3 引数形は第3引数が MidpointRounding へ変換でき
//     なければ CS1503、変換できる形（定数 0 等）と 0 引数・4 引数
//     形は候補 UC-CFAM-CS-F1-03 の固有文言（未対応）のまま保持。
// (2) F1-04：string の個数不正形（PadLeft／PadRight／Equals／
//     Join／Format。実 CS1501）を、具体レシーバ（stringInstance）・
//     変数／リテラルレシーバ（検証層）・静的 String・折り畳み結果
//     レシーバ（unknownReceiverString）の各表面で実 csc の帰属に
//     是正。同機構の隣接セル（Clone／CompareTo／Insert／Remove／
//     ToCharArray／CopyTo／IsNullOrEmpty）も実測どおり展開。
// (3) F1-05：Char.Parse／DateTime.Parse／TimeSpan.Parse の追加
//     引数形。Char.Parse は 0引数＝CS7036・超過＝CS1501。
//     DateTime.Parse は 0引数・4引数以上＝CS1501、プロバイダ／
//     スタイル位置の変換不能＝CS1503、変換できる形は実在
//     オーバーロードとして未対応で名指す。TimeSpan.Parse に
//     3引数形は実在せず CS1501、2引数形は同規則。
// (4) G05-F1-02：Convert クラス全体が帰属表の外だった。先頭の
//     一般ガード（メソッド×最大個数→0引数形は原則 CS1501、
//     例外 FromBase64String＝CS7036／ToString＝CS0120、超過形は
//     CS1501）と、2引数形の基数／プロバイダ振り分け（変換不能＝
//     CS1503、プロバイダ形・ToBase64String の範囲形は実在
//     オーバーロードとして未対応で名指す）で全メソッドへ展開。
//     既存ピン Convert.ToInt32('a', 16) の汎用停止は維持する。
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
const ng = async (id, code, msgPart, category = "CompileError") => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
  // 汎用停止（関数自体の未対応）へ落ちていないこと
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => 汎用停止のまま: ${errOf(r).message}`);
};
// 実在オーバーロードだがアプリ未対応の形：固有文言の「未対応」
// カテゴリで止まり、汎用停止でも CS 帰属でもないこと。
const namedStop = async (id, code, msgPart) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  assert.equal(errOf(r).category, "未対応", `${id}: ${code} => ${errOf(r).category}: ${errOf(r).message}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  assert.ok(!(errOf(r).message || "").includes("この関数は説明に対応していません"), `${id}: ${code} => 汎用停止: ${errOf(r).message}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\n";
const PRE = HEAD + `
string u = Console.ReadLine();
string t = "abc";
byte[] ba = new byte[] { 1, 2 };
char[] ca = new char[5];
`;

// ---- F1-03：Math の個数不正形 ----
test("F1-03: Math の個数不正形が実 csc の帰属で止まる", async () => {
  // 1引数群：0引数形＝CS7036、超過形＝CS1501
  await ng(CS, PRE + "Console.WriteLine(Math.Sin());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(Math.Sin(1, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Sqrt());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(Math.Sqrt(1, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Cos());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(Math.Exp(1, 2));", "CS1501");
  // 実在形が [1] のみで 0引数形も CS1501 の群
  await ng(CS, PRE + "Console.WriteLine(Math.Floor());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Floor(1.5, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Ceiling());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Sign());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Sign(1, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Abs());", "CS1501");
  // 2引数群：不足＝CS7036、超過＝CS1501
  await ng(CS, PRE + "Console.WriteLine(Math.Pow());", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(Math.Pow(1));", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(Math.Pow(1, 2, 3));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Atan2(1));", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(Math.Atan2(1, 2, 3));", "CS1501");
  // Log は実在形 [1,2] で、0引数形も超過形も CS1501
  await ng(CS, PRE + "Console.WriteLine(Math.Log());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Log(1, 2, 3));", "CS1501");
  // Clamp は実在形 [3] のみで、不正個数は全て CS1501
  await ng(CS, PRE + "Console.WriteLine(Math.Clamp(1, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Math.Clamp(1, 2, 3, 4));", "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + "Console.WriteLine(Math.Pow(2, 3));", ["8"]);
  await okOut(CS, PRE + "Console.WriteLine(Math.Sqrt(4));", ["2"]);
  await okOut(CS, PRE + "Console.WriteLine(Math.Floor(1.5));", ["1"]);
  await okOut(CS, PRE + "Console.WriteLine(Math.Sign(-2));", ["-1"]);
  await okOut(CS, PRE + "Console.WriteLine(Math.Clamp(5, 1, 3));", ["3"]);
  await ok(CS, PRE + "Console.WriteLine(Math.Log(100, 10));");
  await ok(CS, PRE + "Console.WriteLine(Math.Sin(0));");
});

test("F1-03: Math.Round の候補形は固有文言を保持し、変換不能な3引数形だけ CS1503", async () => {
  // 候補 UC-CFAM-CS-F1-03 側に分離済みの形（本欠陥の対象外）
  await namedStop(CS, PRE + "Console.WriteLine(Math.Round());", "MidpointRounding");
  await namedStop(CS, PRE + "Console.WriteLine(Math.Round(1.5, 2, 3, 4));", "MidpointRounding");
  await namedStop(CS, PRE + "Console.WriteLine(Math.Round(1.5, 2, 0));", "MidpointRounding");
  // 第3引数が MidpointRounding へ変換できない形は実 csc CS1503
  await ng(CS, PRE + "Console.WriteLine(Math.Round(1.5, 2, 3));", "CS1503");
  await ng(CS, PRE + "Console.WriteLine(Math.Round(1, 2, 3));", "CS1503");
  // 正常形
  await ok(CS, PRE + "Console.WriteLine(Math.Round(1.5));");
  await ok(CS, PRE + "Console.WriteLine(Math.Round(1.5, 0));");
});

// ---- F1-04：string の個数不正形 ----
test("F1-04: string インスタンスメソッドの個数不正形が実 csc の帰属で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(t.PadLeft());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(t.PadLeft(1, 2, 3));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(t.PadRight());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine("abc".PadLeft());', "CS1501");
  // 未確定文字列レシーバ（検証層の表面）
  await ng(CS, PRE + "Console.WriteLine(u.PadLeft());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(u.PadLeft(1, 2, 3));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(t.Equals());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(t.Equals("a", "b"));', "CS0176");
  await ng(CS, PRE + 'Console.WriteLine(t.Equals("a", 5));', "CS0176");
  await ng(CS, PRE + 'Console.WriteLine(t.Equals("a", "b", "x"));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(t.Equals("a", "b", "c", "d"));', "CS1501");
  // StringComparison メンバー形は conv-r8 R8-7 の名指し停止ピンを
  // 維持する（検証層・stringInstance とも構文で通し、引数評価側の
  // 名指し停止に委ねる）。
  await namedStop(CS, PRE + 'Console.WriteLine(t.Equals("ABC", StringComparison.OrdinalIgnoreCase));', "StringComparison");
  await namedStop(CS, PRE + 'Console.WriteLine("abc".Equals("ABC", StringComparison.OrdinalIgnoreCase));', "StringComparison");
  // 同機構の隣接セル（実測）
  await ng(CS, PRE + "Console.WriteLine(t.Clone(1));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(t.CompareTo());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(t.CompareTo("a", "b"));', "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(t.Insert(1));', "CS7036");
  await ng(CS, PRE + 'Console.WriteLine(t.Insert(0, "x", 1));', "CS1501");
  await ng(CS, PRE + "Console.WriteLine(t.Remove());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(t.Remove(0, 1, 2));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(t.ToCharArray(1));", "CS7036");
  await ng(CS, PRE + "Console.WriteLine(t.ToCharArray(0, 1, 2));", "CS1501");
  await ng(CS, PRE + "t.CopyTo(0, ca, 0);", "CS7036");
  await ng(CS, PRE + "t.CopyTo();", "CS1501");
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + "Console.WriteLine(t.PadLeft(5));", ["  abc"]);
  await okOut(CS, PRE + 'Console.WriteLine(t.Equals("abc"));', ["True"]);
  await okOut(CS, PRE + 'Console.WriteLine(t.Insert(1, "x"));', ["axbc"]);
  await ok(CS, PRE + "t.CopyTo(0, ca, 0, 3);");
});

test("F1-04: 静的 String メソッドの個数不正形が実 csc の帰属で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(String.Join());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(String.Format());', "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(String.Equals());', "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(String.Equals("a"));', "CS0120");
  await ng(CS, PRE + 'Console.WriteLine(String.Equals("a", "b", 5));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(String.Equals("a", "b", "c", "d"));', "CS1501");
  await ng(CS, PRE + "Console.WriteLine(String.IsNullOrEmpty());", "CS7036");
  await ng(CS, PRE + 'Console.WriteLine(String.IsNullOrEmpty("a", "b"));', "CS1501");
  // 正常形・実在形は従来どおり受理する
  await okOut(CS, PRE + 'Console.WriteLine(String.Join("-", "a"));', ["a"]);
  await okOut(CS, PRE + 'Console.WriteLine(String.Join("-"));', [""]);
  await ok(CS, PRE + 'Console.WriteLine(String.Format("{0}", 1));');
  await namedStop(CS, PRE + 'Console.WriteLine(String.Equals("a", "b", 0));', "StringComparison");
});

// ---- F1-05：Parse 系の追加引数形 ----
test("F1-05: Char／DateTime／TimeSpan.Parse の個数・追加引数形が実 csc の帰属で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(Char.Parse());", "CS7036");
  await ng(CS, PRE + 'Console.WriteLine(Char.Parse("a", "b"));', "CS1501");
  await ng(CS, PRE + "Console.WriteLine(DateTime.Parse());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(DateTime.Parse("2020/1/1", 5));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(DateTime.Parse("2020/1/1", null, null));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(DateTime.Parse("2020/1/1", null, null, null));', "CS1501");
  await ng(CS, PRE + "Console.WriteLine(TimeSpan.Parse());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(TimeSpan.Parse("1:00", 5));', "CS1503");
  // TimeSpan.Parse に 3 引数形は実在しない（(文字列, null, 0) も CS1501）
  await ng(CS, PRE + 'Console.WriteLine(TimeSpan.Parse("1:00", null, 0));', "CS1501");
  // 変換できる追加引数形は実在オーバーロードとして未対応で名指す
  await namedStop(CS, PRE + 'Console.WriteLine(DateTime.Parse("2020/1/1", null));', "DateTime.Parse");
  await namedStop(CS, PRE + 'Console.WriteLine(TimeSpan.Parse("1:00", null));', "TimeSpan.Parse");
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + 'Console.WriteLine(Char.Parse("a"));', ["a"]);
  await ok(CS, PRE + 'Console.WriteLine(DateTime.Parse("2020/1/1"));');
  await ok(CS, PRE + 'Console.WriteLine(TimeSpan.Parse("1:00"));');
});

// ---- G05-F1-02：Convert クラス全体の個数帰属 ----
test("G05-F1-02: Convert の個数不正形が全メソッドで実 csc の帰属で止まる", async () => {
  await ng(CS, PRE + "Console.WriteLine(Convert.ToInt32());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(Convert.ToInt32("1", 2, 3));', "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Convert.ToBoolean());", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Convert.ToDecimal());", "CS1501");
  await ng(CS, PRE + 'Console.WriteLine(Convert.ToChar("a", "b", "c"));', "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Convert.ToString());", "CS0120");
  await ng(CS, PRE + "Console.WriteLine(Convert.FromBase64String());", "CS7036");
  await ng(CS, PRE + 'Console.WriteLine(Convert.FromBase64String("QQ==", "x"));', "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Convert.ToBase64String(ba, 0, 0, 0, 0));", "CS1501");
  await ng(CS, PRE + "Console.WriteLine(Convert.ChangeType(1));", "CS1501");
  // 変換できない追加引数形は CS1503
  await ng(CS, PRE + "Console.WriteLine(Convert.ToInt32(5, 2));", "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(Convert.ToDouble("1", 5));', "CS1503");
  await ng(CS, PRE + 'Console.WriteLine(Convert.ToString("1", 2));', "CS1503");
  await ng(CS, PRE + "Console.WriteLine(Convert.ChangeType(1, typeof(int), 5));", "CS1503");
  // プロバイダ形・範囲形は実在オーバーロードとして未対応で名指す
  await namedStop(CS, PRE + 'Console.WriteLine(Convert.ToInt32("42", null));', "IFormatProvider");
  await namedStop(CS, PRE + "Console.WriteLine(Convert.ToString(5, null));", "IFormatProvider");
  await namedStop(CS, PRE + "Console.WriteLine(Convert.ToBase64String(ba, 0));", "ToBase64String");
  await namedStop(CS, PRE + "Console.WriteLine(Convert.ChangeType(1, typeof(int), null));", "IFormatProvider");
  // 正常形は従来どおり受理する
  await okOut(CS, PRE + 'Console.WriteLine(Convert.ToInt32("42"));', ["42"]);
  await okOut(CS, PRE + 'Console.WriteLine(Convert.ToInt32("ff", 16));', ["255"]);
  await okOut(CS, PRE + "Console.WriteLine(Convert.ToString(255, 16));", ["ff"]);
  await ok(CS, PRE + 'Console.WriteLine(Convert.ToDouble("1.5"));');
  await ok(CS, PRE + "Console.WriteLine(Convert.ToBase64String(ba));");
});

test("G05-F1-02: 既存ピン Convert.ToInt32('a', 16) の汎用停止は維持される", async () => {
  // adv-b5-csharp のピン（char 型の第1引数は基数形へ振り分けない）
  // は本バッチの帰属展開の対象外であり、従来どおり汎用停止のまま。
  const r = await run(CS, PRE + "Console.WriteLine(Convert.ToInt32('a', 16));");
  assert.ok(errOf(r), "受理されてしまった");
  assert.ok((errOf(r).message || "").includes("この関数は説明に対応していません"), `=> ${errOf(r).message}`);
});
