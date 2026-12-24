// 修正バッチ127：RG-1591（C#：符号なし型への暗黙変換不存在の変換を
// 黙って受理していた FALSE-ACCEPT 2家族）の解消固定。
// 家族A（16件）：符号なし型への実行時変数値変換。バッチ2以来のモデル
// 規則（unchecked の折り返しで受理。台帳 RG-506）は実 Roslyn csc
// 8.0.428 の実測（値によらず全て CS0266）と矛盾するため、統括裁定で
// 廃止し R7-57 ブロックの対象を符号なし目標へ拡張した。ピンを立てて
// いたテスト（バッチ2 D3-followup／バッチ13 R7-57／fix85-xsem）は
// 前提を実 csc で裏取りのうえ同バッチで付け替え済み。
// 家族B（存続6件）：char ソース→狭整数型。char リテラル→byte の decl
// 形は csdiag 宣言分岐の新設分岐で、キャスト包みの assign 形4件は
// cast() の新設ガード（定数式免除の限定）で解消した。
// 期待値は実 csc 8.0.428 の新規実走（2026-12-14、famA127 レーンの
// 624件＋拡大336件列挙）由来。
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

test("RG-1591 家族A 16件: int／long 実行時値→符号なし型は decl／assign とも CS0266", async () => {
  for (const tgt of ["byte", "ushort", "uint", "ulong"]) {
    for (const [srcDecl, srcName] of [["int iv = 65;", "iv"], ["long lv = 65L;", "lv"]]) {
      let r = await run(`${srcDecl} ${tgt} v = ${srcName}; ${W}(v);`);
      assert.equal(r.category, "CompileError", `${tgt} v = ${srcName} (decl)`);
      assert.match(r.error, /CS0266/, `${tgt} v = ${srcName} (decl)`);
      assert.deepEqual(r.outputs, [], `${tgt} v = ${srcName} (decl)`);
      r = await run(`${srcDecl} ${tgt} v; v = ${srcName}; ${W}(v);`);
      assert.equal(r.category, "CompileError", `${tgt} v; v = ${srcName} (assign)`);
      assert.match(r.error, /CS0266/, `${tgt} v; v = ${srcName} (assign)`);
      assert.deepEqual(r.outputs, [], `${tgt} v; v = ${srcName} (assign)`);
    }
  }
});

test("RG-1591 家族B 存続分: char リテラル／キャスト包みの assign 形は CS0266", async () => {
  const forms = [
    `byte v = 'a'; ${W}(v);`,
    `byte v; v = 'a'; ${W}(v);`,
    `byte v; v = (char)65; ${W}(v);`,
    `sbyte v; v = (byte)65; ${W}(v);`,
    `sbyte v; v = (char)65; ${W}(v);`,
    `short v; v = (char)65; ${W}(v);`,
  ];
  for (const code of forms) {
    const r = await run(code);
    assert.equal(r.category, "CompileError", code);
    assert.match(r.error, /CS0266/, code);
    assert.deepEqual(r.outputs, [], code);
  }
});

test("統合時是正2: Parse／Convert の戻り型は同一変換を虚偽拒否しない", async () => {
  // typeOf はメンバー呼び出しの戻り型を一律 "int" へ倒すため、対象
  // 拡張の初版では ulong.Parse→ulong 等の同一変換まで CS0266 で誤拒否
  // した（全スイートの fix100 CSC-01 で検出）。R7-57 ブロック内で
  // <数値型>.Parse と Convert.To<数値型> の戻り型をレシーバ型へ
  // 正して是正した。符号付き目標の同一変換（short.Parse→short）は
  // 土台でも同じ倒れで誤拒否されており、同根是正で受理に変わる。
  for (const code of [
    `ulong u = ulong.Parse("18446744073709551615"); ${W}(u);`,
    `uint u = uint.Parse("4294967295"); ${W}(u);`,
    `ulong u = Convert.ToUInt64("100"); ${W}(u);`,
    `byte b = byte.Parse("100"); ${W}(b);`,
    `short x = short.Parse("5"); ${W}(x);`,
  ]) {
    const r = await run(code);
    assert.equal(r.error, null, code);
    assert.equal(r.outputs.length, 1, code);
  }
  // 戻り型を正しても、暗黙変換の無い組合せは従来どおり CS0266
  // （ソース型名も正しく出る）。
  let r = await run(`byte b = int.Parse("100"); ${W}(b);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /int から byte への暗黙の変換はできません（CS0266/);
  r = await run(`ulong u = long.Parse("100"); ${W}(u);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /long から ulong への暗黙の変換はできません（CS0266/);
});

test("RG-1591 是正の保持面: 明示キャスト・演算・複合代入の折り返しと正当な変換は不変", async () => {
  // 明示キャストの折り返し（実 csc の unchecked 規則そのもの）
  let r = await run(`int iv = 300; byte b = (byte)iv; ${W}(b);`);
  assert.deepEqual(r.outputs, ["44"]);
  // uint 同士の演算の折り返し（実 csc も受理）
  r = await run(`uint u = 0; u = u - 1; ${W}(u);`);
  assert.deepEqual(r.outputs, ["4294967295"]);
  // 複合代入のキャストバック
  r = await run(`byte b = 255; b += 1; ${W}(b);`);
  assert.deepEqual(r.outputs, ["0"]);
  // int 定数の定数変換（範囲内）
  r = await run(`byte b = 65; ${W}(b);`);
  assert.deepEqual(r.outputs, ["65"]);
  // 暗黙変換のあるキャスト包み定数（(char)65→ushort、(long)65→ulong）
  r = await run(`ushort v = (char)65; ${W}(v);`);
  assert.deepEqual(r.outputs, ["65"]);
  r = await run(`ulong v = (long)65; ${W}(v);`);
  assert.deepEqual(r.outputs, ["65"]);
  // (int)65→byte は定数式変換（範囲内）で受理
  r = await run(`byte v = (int)65; ${W}(v);`);
  assert.deepEqual(r.outputs, ["65"]);
  // 拡大方向の実行時値変換は従来どおり受理
  r = await run(`byte b = 65; long l = b; ${W}(l);`);
  assert.deepEqual(r.outputs, ["65"]);
  r = await run(`char c = 'a'; int n = c; ${W}(n);`);
  assert.deepEqual(r.outputs, ["97"]);
});
