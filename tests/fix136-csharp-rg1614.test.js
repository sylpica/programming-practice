// 修正バッチ136：RG-1614（C#：System. 修飾形メンバー定数の
// 虚偽拒否6件＋番号ずれ22件、計28件）の解消固定。機構は、
// System.Int32.MaxValue 等がパーサ上 member(member(var System,
// 型名), MaxValue) になり、評価段 cast() の定数述語
// （csMemberConstIntValue の target.k === "var" 要求）に落ちて
// 定数式として認識されず、R7-57 の CS0266 が walkDiag1585 の
// 定数診断（受理判定・CS0031）に先行していたこと。修正は共有
// 述語を変更せず、cast() 内のローカル述語で (1) R7-57 の免除を
// System.Int32 源×定数式変換の対象型に限定して拡張、
// (2) hasMemberConst127 に System.Int64／UInt64 形を追加、
// (3) RG-1600 ガードに System. 形を追加、(4) System.Int32 直接
// 形の範囲外を宣言・代入とも CS0031 で止めるガードを新設、
// (5) パート2 の定数値取得に System. 形を追加した。期待値は
// 実 Roslyn csc 8.0.428 の全列挙（メンバー定数×目標15型×
// 宣言／代入／キャスト＝3,350件、レーンA）由来で、修正前後の
// per-case 差分は対象28件のみ（FR 6件→受理、DIFF 22件→
// CS0031 一致）であることを全列挙で確認済み。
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

test("RG-1614 FR 6件: System.Int32.MaxValue→uint／ulong は定数式変換で受理され正しい値を提示", async () => {
  for (const t of ["uint", "ulong"]) {
    let r = await run(`${t} v = System.Int32.MaxValue; ${W}(v);`);
    assert.equal(r.error, null, `${t} decl`);
    assert.deepEqual(r.outputs, ["2147483647"], `${t} decl`);
    r = await run(`${t} v = 0; v = System.Int32.MaxValue; ${W}(v);`);
    assert.equal(r.error, null, `${t} assign`);
    assert.deepEqual(r.outputs, ["2147483647"], `${t} assign`);
  }
});

test("RG-1614 FR 2件: System.Int64.MaxValue→ulong は宣言・代入とも受理（別名形と同じ未確定提示）", async () => {
  let r = await run(`ulong v = System.Int64.MaxValue; ${W}(v);`);
  assert.equal(r.error, null);
  r = await run(`ulong v = 0; v = System.Int64.MaxValue; ${W}(v);`);
  assert.equal(r.error, null);
  // 別名形の従来提示と一致すること
  r = await run(`ulong v = Int64.MaxValue; ${W}(v);`);
  assert.equal(r.error, null);
});

test("RG-1614 番号ずれ 22件: 範囲外の System.Int32 定数は宣言・代入とも CS0031", async () => {
  const cases = [];
  for (const t of ["sbyte", "byte", "short", "ushort", "uint", "ulong"])
    cases.push([t, "System.Int32.MinValue"]);
  for (const t of ["sbyte", "byte", "short", "ushort"])
    cases.push([t, "System.Int32.MaxValue"]);
  for (const [t, expr] of cases) {
    let r = await run(`${t} v = ${expr}; ${W}(v);`);
    assert.equal(r.category, "CompileError", `${t} v = ${expr}`);
    assert.match(r.error, /CS0031/, `${t} v = ${expr}`);
    assert.deepEqual(r.outputs, [], `${t} v = ${expr}`);
    r = await run(`${t} v = 0; v = ${expr}; ${W}(v);`);
    assert.equal(r.category, "CompileError", `${t} v; v = ${expr}`);
    assert.match(r.error, /CS0031/, `${t} v; v = ${expr}`);
    assert.deepEqual(r.outputs, [], `${t} v; v = ${expr}`);
  }
});

test("RG-1614 番号ずれ 2件: System.Int64.MinValue→ulong は宣言・代入とも CS0031", async () => {
  let r = await run(`ulong v = System.Int64.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
  r = await run(`ulong v = 0; v = System.Int64.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
});

test("RG-1614 境界の両側: 範囲内の System. 定数は受理、同一型・拡大変換は従来どおり", async () => {
  let r = await run(`uint v = System.UInt32.MaxValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["4294967295"]);
  r = await run(`ulong v = System.UInt32.MinValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["0"]);
  r = await run(`int v = System.Int32.MinValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["-2147483648"]);
  r = await run(`ulong v = System.UInt64.MaxValue; ${W}(v);`);
  assert.equal(r.error, null);
  r = await run(`byte v = System.Byte.MaxValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["255"]);
  // 包み形（キャスト包み・二項）も別名形と一致
  r = await run(`uint v = (int)System.Int32.MaxValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["2147483647"]);
  r = await run(`uint v = System.Int32.MaxValue + 0; ${W}(v);`);
  assert.deepEqual(r.outputs, ["2147483647"]);
});

test("RG-1614 保持面: 定数式変換の対象外の組合せとキーワード／別名形の従来提示は不変", async () => {
  // char 目標は定数式変換の対象外（従来の CS0266 のまま）
  let r = await run(`char v = System.Int32.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // byte 源→sbyte は暗黙変換が無く CS0266 のまま
  r = await run(`sbyte v = System.Byte.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // System.Int64.MaxValue→uint は全形共通で CS0266 のまま
  // （実 csc は CS0031 だが番号是正は別件として分離記録）
  r = await run(`uint v = System.Int64.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  r = await run(`uint v = long.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // キーワード／別名形の対象形は従来どおり受理
  r = await run(`uint v = Int32.MaxValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["2147483647"]);
  r = await run(`ulong v = int.MaxValue; ${W}(v);`);
  assert.deepEqual(r.outputs, ["2147483647"]);
  // RG-1608／RG-1600 の代表形の保持
  r = await run(`ulong v = Int64.MinValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0031/);
  r = await run(`byte v = 0; v = sbyte.MaxValue; ${W}(v);`);
  assert.equal(r.category, "CompileError");
  assert.match(r.error, /CS0266/);
  // RG-1531 HOLD 表面（キーワード形の int 定数範囲外は OverflowException のまま）
  r = await run(`byte v = Int32.MinValue; ${W}(v);`);
  assert.equal(r.category, "OverflowException");
});
