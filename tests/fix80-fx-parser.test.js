// 修正バッチ80・XFUNC-FX レーン（fix80-fx-parser）回帰テスト
// 対象（集中ラウンド F5、証跡 work/focus-f5-evidence/xfunc-fx-report.md
// §3 が正本）:
// - FX-F5-01（P3）: 共有パーサ script.js の「...」照合3箇所（オブジェク
//   トリテラル内スプレッド／parseObjectPattern の残余／parsePatternElement
//   の残余）が先読みトークンの生値 `.v === "."` の3連続だけを照合し、
//   トークン種別（k）を検査しておらず、内容が "." の文字列／文字リテラル
//   （k === "string"）3個（混合形を含む）でスプレッド／残余が捏造され、
//   本物の `...` 形と同値で無言受理されていた。readSlot（バッチ79
//   FX-01）／呼出引数側（バッチ78 XF3-04）と同型・同根の残存。
// 是正: 3箇所全ての照合に、3つの "." トークンそれぞれへの種別ガード
//   （`?.k !== "string"`）を追加した。本物の "." トークンは k が
//   "string" ではないため、本物のスプレッド／残余の受理形は不変。
// オラクル: 実 Node v24.22.1（本バッチで直接実行して実測）— 対象形は
//   全て SyntaxError（"Unexpected string" 等）、本物形は構文正常。
// 対照の要点: 文字列 "." を「キー」や「値」として使う正当な形（オブ
//   ジェクトリテラルの文字列キー等）はガードの対象外であり不変。
import { test } from "node:test";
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
    const em = loaded?.engineModule;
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

const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const runWith = async (id, code, model) => {
  const d = await ready(id);
  return d.simulate(code, model || structuredClone(d.model.defaults), {
    operations: 100000000,
    milliseconds: 120000,
  });
};
const varsOf = (r) => (r.paths || []).map((p) => p.vars);
// 捏造された値が観測可能な形で残っていないこと（停止形の共通判定）
const noFabricated = (r) =>
  varsOf(r).every((v) => !v || (v.y === undefined && v.z === undefined && v.r === undefined));

/* ============ FX-F5-01 対象形1: オブジェクトリテラル内スプレッド ============ */

test("FX-F5-01 JS: オブジェクトリテラルの {\".\" \".\" \".\" a} は停止しスプレッドを捏造しない", async () => {
  for (const code of [
    'let a={x:1}; let o={"." "." "." a}; let y=o.x;',
    'let a={x:1}; let o={"." "." "." a, z:2}; let y=o.z;',
    'let a={x:1}; let o={q:{"." "." "." a}}; let y=o.q.x;',
  ]) {
    const r = await runWith("javascript", code);
    assert.ok(errOf(r), code);
    assert.ok(noFabricated(r), code);
  }
});

test("FX-F5-01 JS: スプレッドの混合形 {.. \".\" a}／{\".\" .. a} は停止する", async () => {
  for (const code of [
    'let a={x:1}; let o={.. "." a}; let y=o.x;',
    'let a={x:1}; let o={"." .. a}; let y=o.x;',
  ]) {
    const r = await runWith("javascript", code);
    assert.ok(errOf(r), code);
    assert.ok(noFabricated(r), code);
  }
});

test("FX-F5-01 JS: スプレッドの文字リテラル形 {'.' '.' '.' a} は停止する", async () => {
  const r = await runWith("javascript", "let a={x:1}; let o={'.' '.' '.' a}; let y=o.x;");
  assert.ok(errOf(r));
  assert.ok(noFabricated(r));
});

/* ============ FX-F5-01 対象形2: parseObjectPattern の残余 ============ */

test("FX-F5-01 JS: オブジェクトパターンの {\".\" \".\" \".\" r} は停止し残余を捏造しない", async () => {
  for (const code of [
    'let o={x:1,y:2}; let {"." "." "." r} = o; let z=r.y;',
    'let o={x:1,y:2}; const {"." "." "." r} = o; let z=r.x;',
    'let o={x:1,y:2}; let r; ({"." "." "." r} = o); let z=r.y;',
    'let o={p:{x:1,y:2}}; let {p: {"." "." "." r}} = o; let z=r.y;',
    'let o={x:1}; let {.. "." r} = o; let z=r.x;',
  ]) {
    const r = await runWith("javascript", code);
    assert.ok(errOf(r), code);
    assert.ok(noFabricated(r), code);
  }
});

/* ============ FX-F5-01 対象形3: parsePatternElement の残余 ============ */

test("FX-F5-01 JS: 配列パターンの [\".\" \".\" \".\" r] は停止し残余を捏造しない", async () => {
  for (const code of [
    'let ["." "." "." r] = [1,2,3]; let z=r[2];',
    'let [a, "." "." "." r] = [1,2,3]; let z=r[0];',
    'var ["." "." "." r] = [1,2,3]; let z=r[0];',
    "let ['.' '.' '.' r] = [1,2,3]; let z=r[0];",
    'let ["." .. r] = [1,2,3]; let z=r[0];',
  ]) {
    const r = await runWith("javascript", code);
    assert.ok(errOf(r), code);
    assert.ok(noFabricated(r), code);
  }
});

/* ============ 対照: 本物のスプレッド／残余は不変 ============ */

test("FX-F5-01 対照: 本物のオブジェクトスプレッド {...a} は不変（是正前と同値）", async () => {
  const base = await runWith("javascript", "let a={x:1}; let o={...a}; let y=o.x;");
  assert.equal(errOf(base), null);
  assert.deepEqual(varsOf(base)[0].o, { x: 1 });
  assert.equal(varsOf(base)[0].y, 1);
  const added = await runWith("javascript", "let a={x:1}; let o={...a, z:2}; let y=o.z;");
  assert.equal(errOf(added), null);
  assert.deepEqual(varsOf(added)[0].o, { x: 1, z: 2 });
  assert.equal(varsOf(added)[0].y, 2);
  const nested = await runWith("javascript", "let a={x:1}; let o={q:{...a}}; let y=o.q.x;");
  assert.equal(errOf(nested), null);
  assert.equal(varsOf(nested)[0].y, 1);
});

test("FX-F5-01 対照: 本物のオブジェクトパターン残余 {...r} は不変", async () => {
  const decl = await runWith("javascript", "let o={x:1,y:2}; let {x, ...r} = o; let z=r.y;");
  assert.equal(errOf(decl), null);
  assert.deepEqual(varsOf(decl)[0].r, { y: 2 });
  assert.equal(varsOf(decl)[0].z, 2);
  const expr = await runWith("javascript", "let o={x:1,y:2}; let r; ({x, ...r} = o); let z=r.y;");
  assert.equal(errOf(expr), null);
  assert.deepEqual(varsOf(expr)[0].r, { y: 2 });
  const nested = await runWith("javascript", "let o={p:{x:1,y:2}}; let {p: {...r}} = o; let z=r.y;");
  assert.equal(errOf(nested), null);
  assert.deepEqual(varsOf(nested)[0].r, { x: 1, y: 2 });
  assert.equal(varsOf(nested)[0].z, 2);
});

test("FX-F5-01 対照: 本物の配列パターン残余 [...r] は不変", async () => {
  const after = await runWith("javascript", "let [a, ...r] = [1,2,3]; let z=r[0];");
  assert.equal(errOf(after), null);
  assert.deepEqual(varsOf(after)[0].r, [2, 3]);
  assert.equal(varsOf(after)[0].z, 2);
  const whole = await runWith("javascript", "let [...r] = [1,2,3]; let z=r[2];");
  assert.equal(errOf(whole), null);
  assert.deepEqual(varsOf(whole)[0].r, [1, 2, 3]);
  const nested = await runWith("javascript", "let [[...r]] = [[1,2]]; let z=r[1];");
  assert.equal(errOf(nested), null);
  assert.deepEqual(varsOf(nested)[0].r, [1, 2]);
  assert.equal(varsOf(nested)[0].z, 2);
});

/* ============ 対照: 文字列 "." の正当な使用は不変（過剰ガードでない） ============ */

test("FX-F5-01 対照: 文字列 \".\" をキー／値に使う正当な形は不変", async () => {
  const key = await runWith("javascript", 'let o = {".": 1}; let y = o["."];');
  assert.equal(errOf(key), null);
  assert.equal(varsOf(key)[0].y, 1);
  const patKey = await runWith("javascript", 'let o = {".": 7}; let {".": v} = o; let y = v;');
  assert.equal(errOf(patKey), null);
  assert.equal(varsOf(patKey)[0].y, 7);
  const val = await runWith("javascript", 'let s = "."; let t = "..."; let y = t.length;');
  assert.equal(errOf(val), null);
  assert.equal(varsOf(val)[0].y, 3);
});

/* ============ 対照: 隣接表面の従来挙動は不変 ============ */

test("FX-F5-01 対照: 2個だけの形 {\".\" \".\" a} は従来どおり停止する", async () => {
  const r = await runWith("javascript", 'let a={x:1}; let o={"." "." a}; let y=o.x;');
  assert.equal(errOf(r), ": が必要です");
  assert.ok(noFabricated(r));
});

test("FX-F5-01 対照: 配列リテラル先頭の本物スプレッド [...a] は従来どおり名指し停止", async () => {
  // 式先頭のスプレッド照合（F5 §3 探索表）は受理経路ではなく従来から
  // 名指し停止。本バッチのガード追加でこの挙動は変えない。
  const r = await runWith("javascript", "let a=[1,2]; let b=[...a, 3]; let z=b[2];");
  assert.equal(errOf(r), "この構文は説明に対応していません：スプレッド構文（...）");
  assert.ok(noFabricated(r));
});

/* ============ 非回帰: 共有パーサの他方言・既是正表面 ============ */

test("非回帰: R の名前付き添字（FX-01）は本物形不変・文字列形は引き続き停止", async () => {
  const ok = await runWith("r", "x <- c(10,20,30)\ny <- x[a = 2]");
  assert.equal(errOf(ok), null);
  assert.deepEqual(varsOf(ok)[0].y, [20]);
  const bad = await runWith("r", 'x <- c(10,20,30)\ny <- x[a "=" 2]');
  assert.ok(errOf(bad));
  assert.deepEqual(varsOf(bad), []);
});
