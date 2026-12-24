// 修正バッチ127：RG-1592（C#：csdiag 静的走査 walkDiag1585 の宣言分岐の
// 暗黙変換表に char／byte ソースが欠落し、実 csc が受理するキャスト包み
// 定数の decl 形11件を CS0031＋虚偽の「範囲外」理由で誤拒否していた
// FALSE-REJECT）の解消固定。あわせて同分岐の是正に伴う RG-1591 家族B
// 遷移4件（CS0031 表記→実 csc の CS0266 へ番号一致）と char リテラル→
// byte の FALSE-ACCEPT 解消を固定する。
// 期待値は実 Roslyn csc 8.0.428 の新規実走（2026-12-14、csdiag127
// レーンの全1,428件列挙）由来。変換表は実 csc の暗黙数値変換表に一致。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

async function run(code) {
  const d = getDefinition("csharp");
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    error: p?.error ? `${p.error.category}: ${p.error.message}` : null,
    category: p?.error?.category ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}
const W = "Console.WriteLine";

test("RG-1592: キャスト包み定数の decl 形11件は実 csc どおり受理される", async () => {
  const forms = [
    ["short", "(byte)65"], ["ushort", "(byte)65"], ["ushort", "(char)65"],
    ["int", "(byte)65"], ["int", "(char)65"],
    ["uint", "(byte)65"], ["uint", "(char)65"],
    ["long", "(byte)65"], ["long", "(char)65"],
    ["ulong", "(byte)65"], ["ulong", "(char)65"],
  ];
  for (const [t, src] of forms) {
    const r = await run(`${t} v = ${src}; ${W}(v);`);
    assert.equal(r.error, null, `${t} v = ${src}`);
    assert.deepEqual(r.outputs, ["65"], `${t} v = ${src}`);
  }
});

test("RG-1592 是正の隣接: 暗黙変換のある組合せは従来どおり受理、無い組合せは CS0266", async () => {
  // 暗黙変換あり（char→ushort／int 等、byte→short 等）
  let r = await run(`ushort v = 'a'; ${W}(v);`);
  assert.deepEqual(r.outputs, ["97"]);
  r = await run(`int v = 'a'; ${W}(v);`);
  assert.deepEqual(r.outputs, ["97"]);
  // 暗黙変換なし：char リテラル→byte は実 csc CS0266（従来は FALSE-ACCEPT）
  r = await run(`byte v = 'a'; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // 暗黙変換なし：sbyte／short への char リテラルも CS0266
  r = await run(`sbyte v = 'a'; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  r = await run(`short v = 'a'; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
});

test("RG-1591 家族B 遷移4件: decl 形の診断番号が実 csc の CS0266 に一致する", async () => {
  const forms = [
    ["byte", "(char)65"], ["sbyte", "(byte)65"],
    ["sbyte", "(char)65"], ["short", "(char)65"],
  ];
  for (const [t, src] of forms) {
    const r = await run(`${t} v = ${src}; ${W}(v);`);
    assert.equal(r.category, "CompileError", `${t} v = ${src}`);
    assert.match(r.error, /CS0266/, `${t} v = ${src}`);
    assert.deepEqual(r.outputs, [], `${t} v = ${src}`);
  }
});

test("RG-1592 是正の保持面: int 定数の範囲外診断は従来どおり、long→ulong 非負は受理", async () => {
  // 実行枝の int 定数範囲外は評価段の OverflowException 提示が従来
  // どおり（RG-1531 HOLD。土台 8a95c331 とバイト同一を対照確認済み）。
  let r = await run(`byte v = 300; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
  // 未実行枝では静的診断の CS0031 が従来どおり提示される（RG-1585）。
  r = await run(`${W}(1); if (false) { byte b = 300; } ${W}(2);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
  assert.deepEqual(r.outputs, []);
  // long 定数→ulong 非負は定数式変換で受理
  r = await run(`ulong v = 65L; ${W}(v);`);
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs, ["65"]);
  // 単項マイナス経由の -1L は評価段の OverflowException 提示が従来
  // どおり先行する（土台 8a95c331 とバイト同一を統括が対照確認済み。
  // 静的診断の CS0031 は提示条件の対象外パスでは出ない）。
  r = await run(`ulong v = -1L; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
});

test("統合時是正: long メンバー定数→ulong は土台の提示を保持する（R7-57 形状免除）", async () => {
  // long／ulong のメンバー定数は isConstantIntegerExpr の対象外
  // （バッチ119 の精度裁定）だが定数式であり、診断は walkDiag1585 の
  // 定数診断が担う。R7-57 の対象拡張で評価段が先行発火すると
  // MaxValue 形が虚偽拒否・MinValue 形が CS0266 へ化けたため、
  // メンバー定数を葉とする定数式を形状免除した（土台 8a95c331 と
  // バイト同一を統括が対照確認済み）。
  let r = await run(`ulong v = long.MaxValue; ${W}(v);`);
  assert.equal(r.error, null);
  r = await run(`ulong v = long.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
  // long メンバー定数→uint は定数式変換の対象外で実 csc CS0266
  // （walkDiag の番号是正が提示される。土台は CS0031 の番号不一致）。
  r = await run(`uint v = long.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // 免除は ulong 目標に限る：char 目標の long／ulong メンバー定数は
  // 土台どおり R7-57 が CS0266 で止める（免除を広げた初版ではこの
  // 3形が虚偽受理化し、ゲート再測定で検出して対象を限定した）。
  for (const src of ["long.MaxValue", "ulong.MaxValue", "long.MinValue"]) {
    r = await run(`char v = ${src}; ${W}(v);`);
    assert.equal(r.category, "CompileError", `char v = ${src}`);
    assert.match(r.error, /CS0266/, `char v = ${src}`);
    assert.deepEqual(r.outputs, [], `char v = ${src}`);
  }
});
