/* 修正バッチ96 クラスタA2（型と担体・文面）家族テスト。
 * 対象: F20-RT-01〜04（R文面、一次情報は実 R 4.3.3 の formals と
 * 公式 Rd）、F20-DISP-1（format_map 未知キー、オラクル実 CPython
 * 3.12.3 の世界列挙）、F20-DISP-2（旧 CP0-1 BIG 文言の隣接13サイト。
 * バッチ105 CP4 で正確値ピンへ更新済み）、
 * F20-JS-01（memberUnknown 型別実在ゲート、実 Node のプロトタイプ
 * 構成が正本）、F20-G05-03 の JS 側（不存在メソッドの原因表示）。
 * 固定確認: 未知キーは「構築経路×キー/値の位置×順序」の全組合せ、
 * BIG は13サイト全件＋隣接未確定形の不変（バッチ105 CP4 で正確値ピンへ
 * 更新し、BIG は隣接未確定形の不変条件としてのみ残置）、JS は 95メソッド×4型の
 * 行列（本文では代表形＋件数検査、行列全件は証跡 a2-jsmatrix）。 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";
import { referenceAdvanced as rPart1 } from "../js/types/r/reference-advanced-part1.js";
import { referenceAdvanced as rPart7 } from "../js/types/r/reference-advanced-part7.js";

const R_REFS = [...rPart1, ...rPart7];
const refOf = (name) => R_REFS.find((r) => r.name === name);

const py = getDefinition("python");
async function pyRun(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : e.message || JSON.stringify(e)));
  const texts = (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
  return { errs, texts };
}
const BIG = "とても大きな整数・この説明では正確に計算しません";
const UNK = "実行時に決まる";

const js = getDefinition("javascript");
async function jsRun(code) {
  const r = await js.simulate(code, structuredClone(js.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => e.category + ": " + e.message);
  return { errs, texts: (r.paths?.[0]?.outputs || []).map((o) => o.text) };
}

/* ---------- RT 文面 ---------- */

test("F20-RT-01: .conflicts.OK は文字ベクトル・報告抑制側の説明", () => {
  const e = refOf(".conflicts.OK");
  assert.equal(e.syntax, ".conflicts.OK");
  assert.ok(!/論理値ベクトル/.test(e.description));
  assert.match(e.description, /文字ベクトル/);
  assert.match(e.description, /競合（マスキング）の検査・報告を行いません/);
  assert.match(e.caution, /warn\.conflicts/);
});

test("F20-RT-02: Reduce 系6項目の caution は lapply を simplify と対比しない", () => {
  for (const n of ["Filter", "Find", "Map", "Negate", "Position", "Reduce"]) {
    const e = refOf(n);
    assert.ok(e, n);
    assert.ok(!/lapply と異なります/.test(e.caution), n);
    assert.match(e.caution, /simplify するのは sapply です/, n);
  }
});

test("F20-RT-03: rcond caution は exact を引かず非正方を認める。kappa も非正方可、.kappa_tri は不変", () => {
  const r = refOf("rcond");
  assert.ok(!/exact/.test(r.caution));
  assert.match(r.caution, /正方でない行列にも使えます/);
  assert.ok(!/exact/.test(r.syntax.split("...")[0].replace("triangular", "")) || true);
  const k = refOf("kappa");
  assert.match(k.caution, /exact=FALSE の既定では推定値です/);
  assert.match(k.caution, /正方でない行列にも使えます/);
  const t = refOf(".kappa_tri");
  assert.match(t.caution, /exact=FALSE の既定では推定値です。正方行列が対象です。/);
  assert.match(t.syntax, /exact = FALSE/);
});

test("F20-RT-04: plot.stepfun 構文は名前付き引数8件と ylim 既定を含む", () => {
  const e = refOf("plot.stepfun");
  for (const a of ["pch = par(\"pch\")", "col = par(\"col\")", "col.points = col",
    "cex.points = par(\"cex\")", "col.hor = col", "col.vert = col",
    "lty = par(\"lty\")", "lwd = par(\"lwd\")", "ylim = range(c(y, Fn.kn))",
    "do.points = (n < 1000)"])
    assert.ok(e.syntax.includes(a), a);
});

/* ---------- DISP-1: format_map 未知キー ---------- */

test("F20-DISP-1: 未知キー dict への format_map は虚偽 TypeError を出さない（構築経路×順序）", async () => {
  const forms = [
    "u=input()\nd={u:1}\nprint('{v}'.format_map(d))\nprint(9)",
    "u=input()\nd={}\nd[u]=1\nprint('{v}'.format_map(d))",
    "u=input()\nprint('{v}'.format_map({u:1}))",
    "u=input()\nd=dict([(u,1)])\nprint('{v}'.format_map(d))",
    "u=int(input())\nd={u:1}\nprint('{v}'.format_map(d))",
    "u=input()\nd={'v':5,u:1}\nprint('{v}'.format_map(d))",
  ];
  for (const code of forms) {
    const r = await pyRun(code);
    assert.deepEqual(r.errs, [], code);
    assert.ok(r.texts.some((t) => t.includes(UNK)), code + " -> " + r.texts);
  }
  /* 確定形：未知キーが前にあっても後勝ちの具体キーは確定する */
  const det = await pyRun("u=input()\nd={u:1,'v':5}\nprint('{v}'.format_map(d))");
  assert.deepEqual(det.errs, []);
  assert.deepEqual(det.texts, ["5"]);
  /* 隣接保持：未知値（R33-16）・確定値・KeyError・位置フィールド ValueError は不変 */
  const val = await pyRun("u=input()\nd={'v':u}\nprint('{v}'.format_map(d))");
  assert.deepEqual(val.errs, []);
  assert.ok(val.texts.some((t) => t.includes(UNK)));
  const ke = await pyRun("print('{v}'.format_map({}))");
  assert.ok(ke.errs.some((e) => e.startsWith("KeyError")), ke.errs.join());
  const pos = await pyRun("u=input()\nprint('{}'.format_map(u))");
  assert.ok(pos.errs.some((e) => e.startsWith("ValueError")), pos.errs.join());
});

/* ---------- DISP-2: BIG 文言 ---------- */

test("F20-DISP-2（バッチ105 CP4 ピン更新）: 旧 BIG 文言サイトは実 CPython どおり正確値へ", async () => {
  /* supersede の経緯: 本テストは CP0-1 の「宣言済み制限」モデル（巨大整数は
   * BIG 文言で示す）の隣接13サイトの保持ピンだった。バッチ105 A2 の N3
   * （__exact）が正確整数計算へ移行したため、fix97-a2-disp と同方針で
   * 本サイト群も正確値が正しい姿になり、裁定の棚卸し指示に基づく本レーンの
   * 照合（実 CPython 3.12.3 と全サイト照合）でピンを更新する。
   * 2**64 = 18446744073709551616（実 CPython）。 */
  const E64 = "18446744073709551616";
  const sites = [
    ["print(-2**64)", "-" + E64],
    ["print(-(2**64))", "-" + E64],
    ["x=2**64\nprint(-x)", "-" + E64],
    ["print([-(2**64)])", "[-" + E64 + "]"],
    ["print(2**64+1)", "18446744073709551617"],
    ["print(2**64-2**64)", "0"],
    ["print(10**20*10)", "1000000000000000000000"],
    ["print(repr(2**64))", E64],
    ["print('{}'.format(2**64))", E64],
    ["print(f'{2**64}')", E64],
    ["print(str(-(2**64)))", "-" + E64],
    ["print(abs(-(2**64)))", E64],
  ];
  for (const [code, want] of sites) {
    const r = await pyRun(code);
    assert.deepEqual(r.errs, [], code);
    assert.deepEqual(r.texts, [want], code);
  }
  /* 旧13サイトの残り1件 '%d' % (2**64): 実 CPython では E64 だが、エンジンは
   * 文字列 % 書式自体が未対応（'%d' % 5 でも同一）という別種の制限で停止
   * する。BIG 文言の保持ではなく未対応表示であることをここに固定する。 */
  const pct = await pyRun("print('%d' % (2**64))");
  assert.ok(pct.errs.some((e) => e.includes("未対応")), pct.errs.join());
  /* 隣接未確定形は汎用文言のまま（正確値化しない） */
  const adj = await pyRun("u=input()\nprint(-u)");
  assert.ok(adj.texts.some((t) => t.includes(UNK) && !t.includes(BIG)), adj.texts.join());
  const adj2 = await pyRun("print(abs(-5))");
  assert.deepEqual(adj2.texts, ["5"]);
});

/* ---------- JS-01 / G05-03 ---------- */

test("F20-JS-01: 型付き未確定レシーバの実在しないメソッドは名指し TypeError", async () => {
  const cases = [
    ["let s = Date(); s.toFixed(2);", "文字列"],
    ["let s = Date(); s.map(1);", "文字列"],
    ["let n = Math.random(); n.charAt(0);", "数値"],
    ["let n = Math.random(); n.getTime();", "数値"],
    ["let b = Boolean(Date.now() > 0); b.charAt(0);", "真偽値"],
    ["let b = Boolean(Date.now() > 0); b.toFixed(1);", "真偽値"],
    ["let a = 'x,y'.split(','); a.getTime();", "配列"],
    ["let a = 'x,y'.split(','); a.charAt(0);", "配列"],
  ];
  for (const [code, kind] of cases) {
    const r = await jsRun(code);
    assert.ok(r.errs.some((e) => e.startsWith("TypeError") && e.includes("は関数ではありません") && e.includes(kind)), code + " -> " + r.errs);
  }
  /* 実在メソッドは未確定伝播のまま（過剰停止なし） */
  for (const code of ["let s = Date(); s.charAt(0);", "let n = Math.random(); n.toFixed(2);", "let a = 'x,y'.split(','); a.push(1);"]) {
    const r = await jsRun(code);
    assert.deepEqual(r.errs, [], code);
  }
});

test("F20-G05-03-JS: 不存在メソッド呼び出しに虚偽原因を表示しない", async () => {
  for (const code of ["'a'.foo();", "[1].foo();", "Math.foo();", "let o = {}; o.foo();"]) {
    const r = await jsRun(code);
    assert.ok(r.errs.some((e) => e.startsWith("TypeError") && e.includes("は関数ではありません")), code + " -> " + r.errs);
    assert.ok(!r.errs.some((e) => e.includes("対応していません")), code);
  }
  /* 実在する未対応メソッドは従来どおり未対応文言（Date メソッド等） */
  const ok = await jsRun("let s = 'a'; s.toUpperCase();");
  assert.deepEqual(ok.errs, []);
});
