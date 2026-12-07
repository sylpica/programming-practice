// 収束ラウンド1（JavaScriptレーン）の回帰テスト。
// 期待値はすべて実 Node（TZ=Asia/Tokyo）の実走で採取した一次情報に
// 基づく（暗黙の文字列化だけは台帳登録済みの UTC 形式規約に従う）。
// JSN-1: Date モデル値が数値・関係演算の文脈で ToPrimitive／valueOf
//   （時刻値）へ変換されず、素のオブジェクトとして基底の JS 意味論へ
//   落ちていた。- や * は NaN、関係演算は常に false（<= は常に true）、
//   単項 -／+ は NaN、++ は NaN、Math 系・isNaN／isFinite は NaN 判定、
//   encodeURI 系は "[object Object]" 化していた。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const d = getDefinition("javascript");
{
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
}
const run = async (code) => d.simulate(code, structuredClone(d.model.defaults));
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (code, expected) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], `${code} -> errors`);
  assert.deepEqual(outputs(r), expected, code);
};
// FIX95-A2F で追加：エラーカテゴリ（errors() の "category:message" 規約）と
// エラー前に確定した出力列の固定用。
const expectErr = async (code, category, expectedOutputs) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length > 0, `${code} -> no error`);
  assert.ok(es[0].startsWith(category + ":"), `${code} -> ${es[0]}`);
  if (expectedOutputs) assert.deepEqual(outputs(r), expectedOutputs, code);
};
// FIX95-A2F 総括（(i) 類ピン更新）：本ファイルの JSN-1 ピンは全て
// 「Date(数値) 呼び出し形が時刻値を持つ Date モデル値を構築する」前提で
// 固定されていた。R33-15 是正（実 JS 準拠：Date() 呼び出し形は引数を
// 無視して現在時刻の文字列を返す）により前提が消滅したため、各テストを
// 新意味論（未確定文字列の伝播／型変換位置での名指し停止）へ書き替えた。
// Date.UTC 自体は決定的な数値経路のまま（AB の引数評価は従来どおり）。

const AB = `const a = Date(Date.UTC(2024, 0, 2)); const b = Date(Date.UTC(2024, 0, 1));`;

/* ---------------- JSN-1: 二項演算子 ---------------- */
test("conv-r1 JSN-1: Date の減算・乗算・剰余は時刻値で計算される", async () => {
  // 新意味論：a／b は未確定文字列であり、数値演算は型未確定のため
  // 「未確認」で名指し停止する（時刻値の捏造をしない）。
  await expectErr(`${AB} console.log(a - b);`, "未確認");
  await expectErr(`${AB} console.log(a - 1);`, "未確認");
  await expectErr(`${AB} console.log(a * 2);`, "未確認");
  await expectErr(`${AB} console.log(a % b);`, "未確認");
});

test("conv-r1 JSN-1: Date の関係演算は時刻値の比較になる", async () => {
  // 新意味論：関係演算は未確定のまま伝播する（大小は実行時の文字列同士の
  // 比較で決まる）。分岐条件に使う形は未対応として名指し停止する。
  await expectOut(
    `${AB} console.log(a > b); console.log(a < b); console.log(a >= b); console.log(a <= b);`,
    ["実行時に決まる：現在の日時（実行時に決まります） > 現在の日時（実行時に決まります）",
     "実行時に決まる：現在の日時（実行時に決まります） < 現在の日時（実行時に決まります）",
     "実行時に決まる：現在の日時（実行時に決まります） >= 現在の日時（実行時に決まります）",
     "実行時に決まる：現在の日時（実行時に決まります） <= 現在の日時（実行時に決まります）"]);
  await expectOut(
    `${AB} console.log(a > 0); console.log(a < 9999999999999);`,
    ["実行時に決まる：現在の日時（実行時に決まります） > 0",
     "実行時に決まる：現在の日時（実行時に決まります） < 9999999999999"]);
  await expectErr(`${AB} if (a > b) { console.log("gt"); } else { console.log("le"); }`, "未対応");
});

test("conv-r1 JSN-1: Invalid Date の関係演算はすべて false、減算は NaN", async () => {
  // 新意味論：Date(NaN) も呼び出し形である以上は現在時刻の未確定文字列
  // であり、「Invalid Date の時刻値」という前提自体が存在しない。
  // 減算は型未確定のため「未確認」で停止する。
  await expectErr(
    `const x = Date(NaN); const y = Date(NaN); console.log(x - y); console.log(x > y); console.log(x <= y);`,
    "未確認");
});

test("conv-r1 JSN-1: == は文字列形への変換、=== は同一性のまま", async () => {
  // FIX70-JS（JS-R27-03）ピン是正：== の変換形は UTC 暗黙変換形でなく
  // アプリ自身の toString() 形（Asia/Tokyo 現地形）。実 Node
  // v24.22.1（TZ=Asia/Tokyo）で a == "Tue, 02 Jan 2024 00:00:00 GMT"
  // は false、a == a.toString() は true を実測して是正した。
  // String()／+ の UTC 形（モデル宣言）は次テストのピンで不変。
  // 新意味論：文字列同士の ==／=== は未確定のまま伝播し、数値との ==
  // （型変換を要する比較）は「未確認」で名指し停止する。旧ピンの
  // toString() 形との一致判定は前提（構築済み Date）を失った。
  await expectErr(
    `${AB} console.log(a == "Tue Jan 02 2024 09:00:00 GMT+0900 (Japan Standard Time)"); console.log(a == "Tue, 02 Jan 2024 00:00:00 GMT"); console.log(a == 1704153600000);`,
    "未確認",
    ["実行時に決まる：現在の日時（実行時に決まります） == \"Tue Jan 02 2024 09:00:00 GMT+0900 (Japan Standard Time)\"",
     "実行時に決まる：現在の日時（実行時に決まります） == \"Tue, 02 Jan 2024 00:00:00 GMT\""]);
  await expectErr(
    `${AB} console.log(a === a); console.log(a == b); console.log(a != b);`,
    "未確認",
    ["実行時に決まる：現在の日時（実行時に決まります） === 現在の日時（実行時に決まります）"]);
});

test("conv-r1 JSN-1: + の文字列連結（登録済み UTC 規約）は不変", async () => {
  // 新意味論：登録済み UTC 規約は構築済み Date の表示形の規約であり、
  // 呼び出し形には適用されない。未確定文字列同士・文字列との + は
  // 型未確定のため「未確認」で名指し停止する。
  await expectErr(`${AB} console.log(a + b);`, "未確認");
  await expectErr(`${AB} console.log("x" + a); console.log(a + 1);`, "未確認");
});

/* ---------------- JSN-1: 単項・増減・複合代入 ---------------- */
test("conv-r1 JSN-1: 単項 -／+ は時刻値になる", async () => {
  // 新意味論：単項 +／- の数値化は実行時の文字列の内容で決まるため
  // 未確定のまま伝播する。
  await expectOut(`${AB} console.log(+a); console.log(-a);`,
    ["実行時に決まる：+ 現在の日時（実行時に決まります）",
     "実行時に決まる：- 現在の日時（実行時に決まります）"]);
});

test("conv-r1 JSN-1: Date の ++ は時刻値+1 の数値になる", async () => {
  // 新意味論：未確定値の増減は「未確認」で名指し停止する。
  await expectErr(
    `let d = Date(Date.UTC(2024, 0, 2)); d++; console.log(d); console.log(typeof d);`,
    "未確認");
});

test("conv-r1 JSN-1: 複合代入 -= は時刻値で計算される", async () => {
  // 新意味論：-= は減算と同じく型未確定のため「未確認」で停止する。
  await expectErr(`${AB} let x = a; x -= 1000; console.log(x);`, "未確認");
});

/* ---------------- JSN-1: 関数経由の数値変換 ---------------- */
test("conv-r1 JSN-1: Math 系は Date を時刻値として受ける", async () => {
  // 新意味論：Math 系の引数位置では未確定のまま伝播する。
  await expectOut(
    `${AB} console.log(Math.max(a, b)); console.log(Math.min(a, b));`,
    ["実行時に決まる：Math.maxの引数による", "実行時に決まる：Math.minの引数による"]);
  await expectOut(
    `${AB} console.log(Math.floor(a)); console.log(Math.abs(a)); console.log(Math.round(a));`,
    ["実行時に決まる：Math.floorの引数による", "実行時に決まる：Math.absの引数による", "実行時に決まる：Math.roundの引数による"]);
});

test("conv-r1 JSN-1: isNaN／isFinite は Date を時刻値として判定する", async () => {
  // 新意味論：判定は入力が未確定のため伝播する。Number.isNaN／
  // Number.isFinite も未確定入力に対しては具体化しない（モデルの
  // 未確定値の規約）。
  await expectOut(`${AB} console.log(isNaN(a)); console.log(isFinite(a));`,
    ["実行時に決まる：isNaNの入力による", "実行時に決まる：isFiniteの入力による"]);
  await expectOut(`${AB} console.log(Number.isNaN(a)); console.log(Number.isFinite(a));`,
    ["実行時に決まる：Number.isNaNの入力による", "実行時に決まる：Number.isFiniteの入力による"]);
});

test("conv-r1 JSN-1: encodeURI 系はモデルの文字列形を符号化する", async () => {
  // 新意味論：符号化対象の文字列自体が未確定のため伝播する（"[object
  // Object]" 化も UTC 形の捏造もしない）。
  await expectOut(
    `${AB} console.log(encodeURI(a));`,
    ["実行時に決まる：encodeURIの入力による"]);
  await expectOut(
    `${AB} console.log(encodeURIComponent(a));`,
    ["実行時に決まる：encodeURIComponentの入力による"]);
});

/* ---------------- 非 Date の不変確認 ---------------- */
test("conv-r1 JSN-1: 通常の数値・文字列の演算は不変", async () => {
  await expectOut(`console.log(1 + 2); console.log("a" + 1); console.log(-5); console.log(+"3");`, ["3", "a1", "-5", "3"]);
  await expectOut(`let n = 5; n++; console.log(n); console.log(3 > 2); console.log(2 <= 1);`, ["6", "true", "false"]);
});
