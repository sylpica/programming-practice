// 修正バッチ62・JS 修正レーンの回帰テスト。対象（conv-r19 JS レーン）：
// - JS-R19-01（P2）: 関係演算子で、数値型でない派生未確定値（文字列型・
//   真偽型）と具体 Symbol の確定 TypeError が未確定伝播に飲み込まれて
//   いた（バッチ61の検査が valueType "number" 限定だった）。
// - JS-R19-02（P2）: 配列に包まれた具体 Symbol が被演算子になると、
//   未確定な相手側に引きずられて確定 TypeError が飲み込まれていた
//   （要素を検査していなかった）。具体同士・組み込み関数の変換位置・
//   メンバー引数位置の同根表面もあわせて固定する。
// - JS-R19-03（P2）: 未確定レシーバのメンバー呼び出しで、バッチ61の
//   ホワイトリスト外の文字列メソッドの引数 TypeError が飲み込まれて
//   いた。変換位置を一般化して検査する（toFixed チェーンの戻り型も）。
// - JS-R19-04（P2）: String.fromCharCode の可変長引数で未確定引数と
//   具体 Symbol／BigInt 引数が混ざると確定 TypeError が飲み込まれて
//   いた（未確定伝播が検査より先に短絡）。兄弟表面（fromCodePoint／
//   Date.UTC／parseFloat 等の第1引数検査の順序）もあわせて固定する。
// - JS-R19-05（P2）: 未確定条件の三項演算子が分岐を評価せず畳むため、
//   分岐内の確定 TypeError が飲み込まれていた。純粋な分岐だけを
//   試行評価して TypeError を表面化させる（?? の同型表面も、左辺が
//   nullish になり得る場合だけ）。
// - 候補2件（padStart／padEnd の埋め文字列位置）は保持：埋め文字列の
//   変換は「埋め込みが必要な場合にだけ」発火し、未確定文字列の長さ
//   （値域知識）なしには確定性を判定できない。従来裁定（値域知識に
//   依存する確定性は欠陥に数えない）と整合させ、未確定伝播のまま
//   であることをピンする。
// 期待値は実 Node v24.22.1 の実走で固定した（関係演算×BigInt は
// 値依存で正当、[1n] は文字列化されて正当、=== は変換しない、
// pad の埋め文字列は埋め込み不要なら変換されない、等を含む）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  return d;
}
const dJS = await makeDef("javascript");
const runJS = (code) => dJS.simulate(code, structuredClone(dJS.model.defaults));
const jsErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const jsOut = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const UNKNOWN_PREFIX = "実行時に決まる";
const expectJSOutU = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(jsErr(r), null, code);
  const outs = jsOut(r);
  assert.equal(outs.length, expected.length, code);
  outs.forEach((o, i) => {
    if (expected[i] === "U") assert.ok(o.startsWith(UNKNOWN_PREFIX), code + " -> " + o);
    else assert.equal(o, expected[i], code);
  });
};
const expectTypeError = async (code) => {
  const r = await runJS(code);
  const e = jsErr(r);
  assert.ok(e, code + " -> エラーにならなかった");
  assert.equal(e.category, "TypeError", code + " -> " + (e.category + ":" + e.message));
  assert.ok(!jsOut(r).includes("after"), code + " -> 後続文が実行された");
};

/* ---------- JS-R19-01：関係演算子×非数値型未確定値×具体 Symbol ---------- */

test("fix62-js R19-01: 文字列型未確定値と Symbol の関係演算は TypeError で止まる", async () => {
  await expectTypeError("console.log(String(Math.random()) < Symbol('a')); console.log('after');");
  await expectTypeError("console.log(String(Math.random()) > Symbol('a')); console.log('after');");
  await expectTypeError("console.log(String(Math.random()) <= Symbol('a')); console.log('after');");
  await expectTypeError("console.log(Symbol('a') >= String(Math.random())); console.log('after');");
});

test("fix62-js R19-01: 真偽型未確定値と Symbol の関係演算は TypeError で止まる", async () => {
  await expectTypeError("console.log((Math.random() < 0.5) < Symbol('a')); console.log('after');");
  await expectTypeError("console.log((Math.random() < 0.5) >= Symbol('a')); console.log('after');");
});

test("fix62-js R19-01: 値依存の関係演算は未確定のまま（行き過ぎなし）", async () => {
  // BigInt との関係演算は実 JS でも値依存で有効。
  await expectJSOutU("console.log((Math.random() < 0.5) < 1n);", ["U"]);
  await expectJSOutU("console.log(String(Math.random()) < 1n);", ["U"]);
  // 数値型未確定×Symbol はバッチ61の是正表面として維持。
  await expectTypeError("console.log(Date.now() < Symbol('a')); console.log('after');");
  // 算術位置の非数値型未確定値は従来どおり「未確認」停止（正直な扱い）。
  {
    const r = await runJS("console.log(String(Math.random()) + Symbol('a')); console.log('after');");
    const e = jsErr(r);
    assert.ok(e && e.category === "未確認", "算術位置は従来どおり未確認で止まる");
  }
});

/* ---------- JS-R19-02：配列に包まれた具体 Symbol ---------- */

test("fix62-js R19-02: 未確定値と [Symbol] の二項演算は TypeError で止まる", async () => {
  await expectTypeError("console.log(Math.random() + [Symbol('a')]); console.log('after');");
  await expectTypeError("console.log([Symbol('a')] + Math.random()); console.log('after');");
  await expectTypeError("console.log(Math.random() + [[Symbol('a')]]); console.log('after');");
  await expectTypeError("console.log(Math.random() + [1, Symbol('a')]); console.log('after');");
  await expectTypeError("console.log(Math.random() * [Symbol('a')]); console.log('after');");
  await expectTypeError("console.log(Math.random() < [Symbol('a')]); console.log('after');");
  await expectTypeError("let x = Math.random(); x += [Symbol('a')]; console.log('after');");
});

test("fix62-js R19-02: 具体同士でも [Symbol] の二項演算は TypeError で止まる", async () => {
  await expectTypeError("console.log([Symbol('a')] + 1); console.log('after');");
  await expectTypeError("console.log([Symbol('a')] * 2); console.log('after');");
  await expectTypeError("console.log(1 + [1, [Symbol('a')]]); console.log('after');");
});

test("fix62-js R19-02: 変換しない・文字列化で済む形は未確定のまま（行き過ぎなし）", async () => {
  // [1n] は文字列化されるだけで値依存。
  await expectJSOutU("console.log(Math.random() + [1n]);", ["U"]);
  await expectJSOutU("console.log(Math.random() < [1n]);", ["U"]);
  // === は変換しない。
  await expectJSOutU("console.log(Math.random() === [Symbol('a')]);", ["U"]);
  // 明示的な文字列化（join）は従来どおり TypeError。
  await expectTypeError("console.log([Symbol('a'), 1].join(',')); console.log('after');");
});

/* ---------- JS-R19-03：未確定レシーバの文字列メソッド引数 ---------- */

test("fix62-js R19-03: 数値変換位置の引数 TypeError が止まる", async () => {
  await expectTypeError("console.log(String(Math.random()).charAt(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).charCodeAt(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).codePointAt(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).at(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).slice(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).slice(0, 1n)); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).substring(0, Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).charAt(1n)); console.log('after');");
  // 長さ位置（padStart 第1引数）は埋め文字列と違い常時変換される。
  await expectTypeError("console.log(String(Math.random()).padStart(Symbol('a'), 'x')); console.log('after');");
});

test("fix62-js R19-03: 文字列変換位置の引数 TypeError が止まる", async () => {
  await expectTypeError("console.log(String(Math.random()).concat(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).split(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).split('x', Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).replace(Symbol('a'), 'x')); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).replace('a', Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).replaceAll(Symbol('a'), 'x')); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).match(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).search(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).normalize(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).localeCompare(Symbol('a'))); console.log('after');");
});

test("fix62-js R19-03: toFixed チェーンでも文字列メソッドの引数検査が効く", async () => {
  await expectTypeError("console.log((Math.random().toFixed(2)).includes(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log((Math.random().toFixed(2)).charAt(Symbol('a'))); console.log('after');");
});

test("fix62-js R19-03: 変換されない引数・文字列化で済む BigInt は未確定のまま", async () => {
  await expectJSOutU("console.log(String(Math.random()).concat(1n));", ["U"]);
  await expectJSOutU("console.log(String(Math.random()).includes(1n));", ["U"]);
  await expectJSOutU("console.log(String(Math.random()).toUpperCase(Symbol('a')));", ["U"]);
  await expectJSOutU("console.log(Math.random().toFixed(2, Symbol('a')));", ["U"]);
  // バッチ61の是正表面は維持。
  await expectTypeError("console.log(String(Math.random()).startsWith(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String(Math.random()).repeat(Symbol('a'))); console.log('after');");
});

/* ---------- JS-R19-04：可変長引数・第1引数検査の順序 ---------- */

test("fix62-js R19-04: String.fromCharCode の可変長引数で TypeError が止まる", async () => {
  await expectTypeError("console.log(String.fromCharCode(Math.random(), Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String.fromCharCode(Math.random(), 1n)); console.log('after');");
  await expectTypeError("console.log(String.fromCharCode(Symbol('a'), Math.random())); console.log('after');");
  await expectTypeError("console.log(String.fromCharCode(65, Math.random(), Symbol('a'))); console.log('after');");
});

test("fix62-js R19-04: 兄弟表面（fromCodePoint／Date.UTC／Date 複数引数）でも止まる", async () => {
  await expectTypeError("console.log(String.fromCodePoint(Math.random(), Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(String.fromCodePoint(Math.random(), 1n)); console.log('after');");
  await expectTypeError("console.log(Date.UTC(Math.random(), Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(Date.UTC(2020, Math.random(), 1n)); console.log('after');");
  // FIX95-A2F（(i) 類ピン更新）：旧ピンは Date(複数引数) を構築形とみなし
  // 引数変換位置の Symbol で TypeError を期待していた。実 JS では Date()
  // 呼び出し形は引数を一切評価・変換せず現在時刻の文字列を返すため、
  // R33-15 是正後はエラーにならず未確定文字列が返り後続文も実行される。
  await expectJSOutU("console.log(Date(2020, Math.random(), Symbol('a'))); console.log('after');", ["U", "after"]);
});

test("fix62-js R19-04: 配列に包まれた Symbol も組み込み関数の変換位置で止まる", async () => {
  await expectTypeError("console.log(String.fromCharCode(Math.random(), [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(String.fromCodePoint(Math.random(), [[Symbol('a')]])); console.log('after');");
  await expectTypeError("console.log(Date.UTC(2020, Math.random(), [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(Math.max(Math.random(), [Symbol('a')])); console.log('after');");
  await expectTypeError("console.log(Math.abs([Symbol('a')])); console.log('after');");
});

test("fix62-js R19-04: 第1引数だけが変換される関数の検査順序", async () => {
  await expectTypeError("console.log(parseFloat(Symbol('a'), Math.random())); console.log('after');");
  await expectTypeError("console.log(Number.parseFloat(Symbol('a'), Math.random())); console.log('after');");
  await expectTypeError("console.log(isNaN(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(isFinite(Symbol('a'), Math.random())); console.log('after');");
  await expectTypeError("console.log(encodeURIComponent(Symbol('a'))); console.log('after');");
  await expectTypeError("console.log(parseFloat([Symbol('a')], Math.random())); console.log('after');");
  await expectTypeError("console.log(isNaN([Symbol('a')])); console.log('after');");
  // 変換されない余分な引数は従来どおり無視される（実 Node どおり）。
  await expectJSOutU("console.log(parseFloat(Math.random(), Symbol('a')));", ["U"]);
  await expectJSOutU("console.log(isFinite(Math.random(), [Symbol('a')]));", ["U"]);
  await expectJSOutU("console.log(String.fromCharCode(Math.random(), 65));", ["U"]);
});

/* ---------- JS-R19-05：未確定条件の三項演算子 ---------- */

test("fix62-js R19-05: 三項演算子の分岐内の確定 TypeError が表面化する", async () => {
  await expectTypeError("console.log(Math.random() > 0.5 ? Symbol('a') * Math.random() : 0); console.log('after');");
  await expectTypeError("console.log(Math.random() > 0.5 ? 0 : Symbol('a') + Math.random()); console.log('after');");
  await expectTypeError("let b = Math.random() < 0.5; console.log(b ? 1n + Math.random() : 0); console.log('after');");
  // 入れ子の三項でも表面化する。
  await expectTypeError("console.log(Math.random() > 0.5 ? (Math.random() > 0.3 ? Symbol('a') + Math.random() : 1) : 2); console.log('after');");
});

test("fix62-js R19-05: 健全な三項・副作用を含む分岐は従来どおり未確定", async () => {
  await expectJSOutU("console.log(Math.random() > 0.5 ? 'ok' : 0); console.log('after');", ["U", "after"]);
  // 片方の分岐に副作用（メソッド呼び出し）がある形は試行評価の
  // 対象外で、従来どおり未確定へ畳む（保守側の保持）。
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1].push(2) : 0); console.log('after');", ["U", "after"]);
  // 条件が確定していれば選ばれた側だけが評価される（従来どおり）。
  {
    const r = await runJS("console.log(1 > 0.5 ? Symbol('a') * 2 : 0); console.log('after');");
    const e = jsErr(r);
    assert.ok(e && e.category === "TypeError", "確定条件の選択分岐は従来どおり TypeError");
  }
  {
    const r = await runJS("console.log(0 > 0.5 ? Symbol('a') * 2 : 7); console.log('after');");
    assert.equal(jsErr(r), null);
    assert.deepEqual(jsOut(r), ["7", "after"]);
  }
});

test("fix62-js R19-05: ?? の同型表面（左辺が nullish になり得る場合だけ）", async () => {
  // 左辺が型不定の未確定値なら右辺が評価され得るため表面化する。
  await expectTypeError("console.log(document.getElementById('x') ?? (Symbol('a') + 1)); console.log('after');");
  // 左辺が数値型と判明している未確定値は nullish になり得ず、
  // 実 JS でも右辺は評価されないため未確定のまま（行き過ぎなし）。
  await expectJSOutU("console.log(Math.random() ?? (Symbol('a') + 1)); console.log('after');", ["U", "after"]);
});

/* ---------- 候補2件の保持（値域知識依存） ---------- */

test("fix62-js 候補保持: pad の埋め文字列は値域知識依存のため未確定のまま", async () => {
  // String.prototype.padStart／padEnd の埋め文字列は、埋め込みが
  // 必要な場合にだけ ToString 変換される（ECMA-262）。未確定文字列
  // の長さが目標長に達するかは値域知識なしには決まらないため、
  // 従来裁定どおり欠陥に数えず未確定伝播を保持する。
  await expectJSOutU("console.log(String(Math.random()).padStart(10, Symbol('a'))); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(String(Math.random()).padEnd(100, Symbol('a'))); console.log('after');", ["U", "after"]);
});
