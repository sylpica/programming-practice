// 修正バッチ60・JS修正レーンの回帰テスト。対象：
// - JS-R17-01（P2）: Map.set／Set.add が未確定キー／要素の挿入を落とし、
//   size・has・get が不完全な状態に基づく具体値を返していた。
//   是正：未確定キー／要素を内部状態へ格納し、size は未確定化。
//   未確定キーによる delete／getOrInsert は変更の落下として記録
//   （__jsTaint）し、後続の読み取りで具体化しない。集合演算も同様。
// - JS-R17-02（P2）: Array.prototype.includes が未確定の検索要素に
//   対して具体値 false を返していた（伝播対象から args[0] を除外）。
// - JS-R17-03（P2）: includes／indexOf／lastIndexOf が未確定要素を
//   含む配列の「不在」（false／-1）を具体化していた。
// - 軸拡張スイープ（個数軸・表示軸・演算子軸）で見つけた同根：
//   splice／fill／copyWithin／unshift の変更落下、sort の順序捏造、
//   配列 toString／+ 連結の内部表現 "[object Object]" 漏れ、
//   length への未確定値代入の RangeError 具体化、TypedArray 要素
//   書き込みの NaN→0 化、DataView setter／ArrayBuffer resize・
//   transfer／Date setter／Uint8Array.setFromBase64・setFromHex の
//   変更落下、RegExp lastIndex 未確定時の exec 具体化。
// 期待値は実 Node v24.22.1／ECMA-262 と、モデルの既存規約
// （未確定値は捏造せず伝播、変更が表現できない場合は未確認で
// 名指し停止）で固定した。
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
const expectJSOut = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(jsErr(r), null, code);
  assert.deepEqual(jsOut(r), expected, code);
};
// outputs[i] が未確定値の表示であること（他の位置は完全一致）。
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
const expectJSUnconfirmed = async (code) => {
  const r = await runJS(code);
  const e = jsErr(r);
  assert.ok(e, code);
  assert.equal(e.category, "未確認", code + " -> " + (e.message ?? ""));
};

/* ---------- JS-R17-01：Map.set／Set.add の未確定キー／要素 ---------- */

test("fix60-js R17-01: Set.add の未確定要素が格納され size が未確定化する", async () => {
  await expectJSOutU("let st = new Set(); st.add(Math.random()); console.log(st.size);", ["U"]);
  await expectJSOutU("let st = new Set(); st.add(5); st.add(Math.random()); console.log(st.size);", ["U"]);
  await expectJSOutU("let st = new Set(); st.add(1); st.add(2); st.add(Math.random()); st.add(3); console.log(st.size);", ["U"]);
  // 同一変数の再追加・別呼び出しの追加でも具体値を捏造しない。
  await expectJSOutU("let st = new Set(); let x = Math.random(); st.add(x); st.add(x); console.log(st.size);", ["U"]);
  await expectJSOutU("let st = new Set(); st.add(Math.random()); st.add(Math.random()); console.log(st.size);", ["U"]);
});

test("fix60-js R17-01: Map.set の未確定キーが格納され size が未確定化する", async () => {
  await expectJSOutU("let m = new Map(); m.set(Math.random(), 'v'); console.log(m.size);", ["U"]);
  await expectJSOutU("let m = new Map(); m.set('a', 1); m.set(Math.random(), 2); m.set('b', 3); console.log(m.size);", ["U"]);
  // 未確定「値」（キーでない側）は従来どおり具体 size のまま格納される。
  await expectJSOut("let m = new Map(); m.set('k', Math.random()); console.log(m.size);", ["1"]);
});

test("fix60-js R17-01: 未確定キー格納後の has／get は不在を具体化しない", async () => {
  await expectJSOutU("let m = new Map(); m.set(Math.random(), 'v'); console.log(m.get(0.25));", ["U"]);
  await expectJSOutU("let st = new Set(); st.add(Math.random()); console.log(st.has(0.5));", ["U"]);
  // 具体項目の存在は未確定要素があっても確定する。
  await expectJSOut("let st = new Set(); st.add(Math.random()); st.add(0.5); console.log(st.has(0.5));", ["true"]);
  // 未確定キーより後に具体 set されたキーの値は確定する（上書き済み）。
  await expectJSOut("let m = new Map(); let x = Math.random(); m.set(x, 1); m.set(0.5, 2); console.log(m.get(0.5));", ["2"]);
  // 具体 set の後に未確定キーで set されると上書きの可能性が残る。
  await expectJSOutU("let m = new Map(); let x = Math.random(); m.set(0.5, 2); m.set(x, 1); console.log(m.get(0.5));", ["U"]);
});

test("fix60-js R17-01: メソッドチェーンの後続の具体 set／add が落ちない", async () => {
  await expectJSOutU("let m = new Map(); m.set(Math.random(), 1).set('a', 2); console.log(m.size); console.log(m.get('a'));", ["U", "2"]);
  await expectJSOut("let st = new Set(); st.add(Math.random()).add(7); console.log(st.has(7));", ["true"]);
});

test("fix60-js R17-01: 未確定キーの delete／getOrInsert は変更の落下として記録される", async () => {
  await expectJSOutU("let m = new Map(); m.set('a', 1); m.delete(Math.random()); console.log(m.get('a'));", ["U"]);
  await expectJSOutU("let st = new Set(); st.add(1); st.delete(Math.random()); console.log(st.has(1));", ["U"]);
  await expectJSOutU("let m = new Map(); m.set('a', 1); m.delete(Math.random()); console.log(m.size);", ["U"]);
  await expectJSOutU("let m = new Map(); m.getOrInsert(Math.random(), 9); console.log(m.size); console.log(m.get(0.5));", ["U", "U"]);
  await expectJSOutU("let m = new Map(); m.set(Math.random(), 1); console.log(m.getOrInsert('a', 2));", ["U"]);
  // 具体キーの getOrInsert は従来どおり。
  await expectJSOut("let m = new Map(); m.set('a', 1); console.log(m.getOrInsert('a', 9));", ["1"]);
  await expectJSOut("let m = new Map(); console.log(m.getOrInsert('a', 9)); console.log(m.get('a'));", ["9", "9"]);
  // clear で記録も消え、具体値に戻る。
  await expectJSOut("let st = new Set(); st.add(1); st.delete(Math.random()); st.clear(); st.add(2); console.log(st.has(2)); console.log(st.size);", ["true", "1"]);
});

test("fix60-js R17-01: 集合演算は未確定要素を含む集合と具体化しない", async () => {
  await expectJSOutU("let a = new Set([1]); let b = new Set(); b.add(Math.random()); console.log(a.union(b));", ["U"]);
  await expectJSOutU("let a = new Set([1, 2]); let b = new Set(); b.add(Math.random()); console.log(a.intersection(b));", ["U"]);
  await expectJSOutU("let a = new Set([1, 2]); let b = new Set(); b.add(Math.random()); console.log(a.difference(b));", ["U"]);
  await expectJSOutU("let a = new Set([1]); let c = new Set(); c.add(Math.random()); console.log(a.isSubsetOf(c));", ["U"]);
  await expectJSOutU("let a = new Set([1, 2]); let c = new Set(); c.add(Math.random()); console.log(a.isSupersetOf(c));", ["U"]);
  await expectJSOutU("let a = new Set([1]); let c = new Set(); c.add(Math.random()); console.log(a.isDisjointFrom(c));", ["U"]);
  // 具体同士は従来どおり。
  await expectJSOut("let a = new Set([1]); let b = new Set([2]); console.log(a.union(b).size); console.log(a.union(b).has(2));", ["2", "true"]);
});

test("fix60-js R17-01: WeakMap／WeakSet と具体 Symbol キーは不変", async () => {
  await expectJSOutU("let w = new WeakMap(); w.set(Math.random(), 1); let o = {}; console.log(w.has(o));", ["U"]);
  await expectJSOutU("let w = new WeakSet(); w.add(Math.random()); let o = {}; console.log(w.has(o));", ["U"]);
  await expectJSOut("let st = new Set(); let s = Symbol('a'); st.add(s); console.log(st.has(s)); console.log(st.size);", ["true", "1"]);
  await expectJSOut("let st = new Set(); let o = {a: 1}; st.add(o); console.log(st.has(o)); console.log(st.size);", ["true", "1"]);
});

/* ---------- JS-R17-02：includes の未確定検索要素 ---------- */

test("fix60-js R17-02: includes は未確定の検索要素を false へ具体化しない", async () => {
  await expectJSOutU("console.log([0.5].includes(Math.random()));", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log([1, 2].includes(x));", ["U"]);
  await expectJSOutU("console.log(['a', 'b'].includes(String(Math.random())));", ["U"]);
  await expectJSOutU("console.log([1000, 2000].includes(Date.now()));", ["U"]);
  await expectJSOutU("console.log([1n, 2n].includes(Math.random()));", ["U"]);
  // 具体検索は従来どおり。
  await expectJSOut("console.log([1, 2].includes(2)); console.log([1, 2].includes(3));", ["true", "false"]);
  await expectJSOut("let s = Symbol('a'); console.log([s].includes(s));", ["true"]);
});

/* ---------- JS-R17-03：未確定要素を含む配列の「不在」具体化 ---------- */

test("fix60-js R17-03: 未確定要素がある場合の不在は未確定になる", async () => {
  await expectJSOutU("let x = Math.random(); console.log([x].includes(0.5));", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log([x].indexOf(0.5));", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log([x, 10, 20].includes(30));", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log([x, 10, 20].indexOf(30));", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log([x, 10, 20].lastIndexOf(30));", ["U"]);
});

test("fix60-js R17-03: 到達経路（push／添字代入／連結／反転）を問わず同じ裁定", async () => {
  await expectJSOutU("let a = [10, 20]; a.push(Math.random()); console.log(a.includes(30));", ["U"]);
  await expectJSOutU("let a = [10, 20]; a[2] = Math.random(); console.log(a.includes(30));", ["U"]);
  await expectJSOutU("let x = Math.random(); let a = [x].concat([5]); console.log(a.includes(9));", ["U"]);
  await expectJSOutU("let x = Math.random(); let a = [x, 5]; a.reverse(); console.log(a.indexOf(9));", ["U"]);
  await expectJSOutU("let a = [1, 2, 3]; a.fill(Math.random()); console.log(a.includes(9));", ["U"]);
  await expectJSOutU("let a = [1, 2, 3]; a.splice(1, 0, Math.random()); console.log(a.includes(9));", ["U"]);
});

test("fix60-js R17-03: 確定一致と走査範囲外の未確定要素は具体値のまま", async () => {
  await expectJSOut("let x = Math.random(); console.log([x, 1].includes(1));", ["true"]);
  await expectJSOut("let x = Math.random(); console.log([1, x, 3].includes(3));", ["true"]);
  await expectJSOut("let x = Math.random(); console.log([10, x, 20].indexOf(10));", ["0"]);
  await expectJSOut("let x = Math.random(); console.log([x, 10, 20].lastIndexOf(20));", ["2"]);
  // 確定一致より手前（indexOf）／後方（lastIndexOf）の未確定要素は結果を揺らす。
  await expectJSOutU("let x = Math.random(); console.log([10, x, 20].indexOf(20));", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log([10, 20, x].lastIndexOf(10));", ["U"]);
  // fromIndex で走査範囲から外れた未確定要素は影響しない。
  await expectJSOut("let x = Math.random(); console.log([x, 10].indexOf(30, 1));", ["-1"]);
  await expectJSOut("let x = Math.random(); console.log([x, 10].includes(30, 1));", ["false"]);
  await expectJSOutU("let x = Math.random(); console.log([10, 20, x].indexOf(30, -1));", ["U"]);
  // NaN の意味論（includes は SameValueZero、indexOf は厳密等価）は不変。
  await expectJSOut("console.log([NaN].includes(NaN)); console.log([NaN].indexOf(NaN));", ["true", "-1"]);
});

/* ---------- スイープ：変更系メソッドの落下（演算子軸・複数回操作） ---------- */

test("fix60-js sweep: splice／fill／copyWithin／unshift の未確定引数", async () => {
  // 挿入・充填する値の未確定は要素として格納され、length は確定する。
  await expectJSOutU("let a = [1, 2, 3]; a.splice(1, 0, Math.random()); console.log(a.length); console.log(a.includes(2));", ["4", "true"]);
  await expectJSOutU("let a = [1]; console.log(a.unshift(Math.random())); console.log(a.includes(1));", ["2", "true"]);
  // 位置・範囲・削除数の未確定は変更自体が決まらないため未確認停止。
  await expectJSUnconfirmed("let a = [1, 2, 3]; a.splice(Math.random(), 1);");
  await expectJSUnconfirmed("let a = [1, 2, 3]; a.splice(0, Math.random());");
  await expectJSUnconfirmed("let a = [1, 2, 3]; a.fill(9, Math.random());");
  await expectJSUnconfirmed("let a = [1, 2, 3]; a.copyWithin(Math.random(), 0);");
  // 具体引数は従来どおり。
  await expectJSOut("let a = [1, 2, 3]; a.splice(1, 1); console.log(a.length); console.log(a[1]);", ["2", "3"]);
  await expectJSOut("let a = [1, 2, 3]; a.fill(9, 1); console.log(a[0]); console.log(a[2]);", ["1", "9"]);
});

test("fix60-js sweep: sort／toSorted の未確定要素と比較関数位置", async () => {
  await expectJSUnconfirmed("let x = Math.random(); let a = [x, 3, 1]; a.sort();");
  await expectJSUnconfirmed("let a = [3, 1, 2]; a.sort(Math.random());");
  await expectJSOutU("let x = Math.random(); console.log([x, 3, 1].toSorted());", ["U"]);
  await expectJSOut("let a = [3, 1, 2]; a.sort(); console.log(a[0]); console.log(a[2]);", ["1", "3"]);
});

/* ---------- スイープ：表示軸 ---------- */

test("fix60-js sweep: 配列の文字列化で内部表現が漏れない", async () => {
  await expectJSOutU("let x = Math.random(); console.log([x, 5].toString());", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log([[x], 5].toString());", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log('v=' + [x, 5]);", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log([x, 5].join('-'));", ["U"]);
  await expectJSOutU("let x = Math.random(); console.log(String([x, 5]));", ["U"]);
  // 具体配列・通常オブジェクトの文字列化は従来どおり。
  await expectJSOut("console.log('v=' + [1, 5]);", ["v=1,5"]);
  await expectJSOut("let x = Math.random(); console.log('' + {a: x});", ["[object Object]"]);
  await expectJSOut("console.log([{a: 1}, 5].toString());", ["[object Object],5"]);
});

test("fix60-js sweep: 最終状態表示に内部マーカー（__jsTaint）が漏れない", async () => {
  const r = await runJS("let st = new Set(); st.add(1); st.delete(Math.random()); console.log(st);");
  assert.equal(jsErr(r), null);
  const text = jsOut(r)[0];
  assert.ok(!text.includes("__jsTaint"), text);
  assert.ok(text.includes("values: 0: 1"), text);
  assert.ok(text.includes(UNKNOWN_PREFIX), text);
});

/* ---------- スイープ：個数軸 ---------- */

test("fix60-js sweep: length への未確定値代入は RangeError へ具体化しない", async () => {
  await expectJSUnconfirmed("let a = [1, 2, 3]; a.length = Math.random();");
  await expectJSUnconfirmed("let a = [1, 2, 3]; let n = parseInt(String(Math.random())); a.length = n;");
  await expectJSOut("let a = [1, 2, 3]; a.length = 2; console.log(a.length);", ["2"]);
  // 要素の未確定と個数の未確定は別：要素が未確定でも length は確定。
  await expectJSOut("let x = Math.random(); console.log([x, x].length);", ["2"]);
});

/* ---------- スイープ：ビュー（TypedArray／DataView／ArrayBuffer） ---------- */

test("fix60-js sweep: TypedArray 要素書き込みの未確定値は 0 へ化けない", async () => {
  await expectJSUnconfirmed("let ta = new Uint8Array([9, 9]); ta.fill(Math.random());");
  await expectJSUnconfirmed("let ta = new Uint8Array([9, 9]); ta[0] = Math.random();");
  await expectJSUnconfirmed("let ta = new Uint8Array([9, 9]); ta.set([Math.random()]);");
  await expectJSUnconfirmed("let ta = new Uint8Array([9, 9, 9]); ta.set([7], Math.random());");
  await expectJSUnconfirmed("let ta = new Uint8Array([9, 8, 7]); ta.copyWithin(Math.random(), 0);");
  await expectJSUnconfirmed("let ta = new Uint8Array([9, 9]); ta.fill(5, Math.random());");
  await expectJSUnconfirmed("let ta = new BigInt64Array([9n, 9n]); ta.fill(Math.random());");
  await expectJSUnconfirmed("let ta = new Uint8Array([9, 9]); let b = ta.with(0, Math.random());");
  await expectJSOut("let ta = new Uint8Array([9, 9]); ta.fill(5); console.log(ta[0]); ta.set([7], 1); console.log(ta[1]); console.log(ta.includes(7));", ["5", "7", "true"]);
});

test("fix60-js sweep: DataView setter／ArrayBuffer 変更系の未確定引数は未確認停止", async () => {
  await expectJSUnconfirmed("let dv = new DataView(new ArrayBuffer(4)); dv.setInt8(0, Math.random());");
  await expectJSUnconfirmed("let dv = new DataView(new ArrayBuffer(4)); dv.setInt8(Math.random(), 5);");
  await expectJSUnconfirmed("let dv = new DataView(new ArrayBuffer(8)); dv.setBigInt64(0, Math.random());");
  await expectJSUnconfirmed("let ab = new ArrayBuffer(4, {maxByteLength: 8}); ab.resize(Math.random());");
  await expectJSUnconfirmed("let ab = new ArrayBuffer(4); let b = ab.transfer(Math.random());");
  await expectJSUnconfirmed("let ta = new Uint8Array(4); ta.setFromBase64(String(Math.random()));");
  // getter 系は従来どおり未確定伝播。
  await expectJSOutU("let dv = new DataView(new ArrayBuffer(4)); dv.setInt8(1, 7); console.log(dv.getInt8(Math.random()));", ["U"]);
  await expectJSOut("let dv = new DataView(new ArrayBuffer(4)); dv.setInt8(0, 7); console.log(dv.getInt8(0));", ["7"]);
});

test("fix60-js sweep: Date setter と RegExp lastIndex の未確定", async () => {
  // FIX95-A2F（(i) 類ピン更新）：旧ピンは Date(0) を構築済み Date とする
  // 前提で setter の未確定引数を「未確認」停止としていた。R33-15 是正後は
  // Date() は未確定文字列であり、文字列に setTime／setUTCFullYear は存在
  // しないため、実 JS どおり TypeError で止まる（引数の未確定性に到達
  // する前にメソッド不存在で停止する）。
  for (const code of [
    "let dt = Date(0); dt.setTime(Math.random());",
    "let dt = Date(0); dt.setUTCFullYear(Math.random());",
  ]) {
    const r = await runJS(code);
    const e = jsErr(r);
    assert.ok(e, code);
    assert.equal(e.category, "TypeError", code + " -> " + (e.message ?? ""));
  }
  await expectJSUnconfirmed("let re = RegExp('a', 'g'); re.lastIndex = Math.random(); console.log(re.exec('a'));");
  await expectJSOut("let re = RegExp('a', 'g'); console.log(re.exec('ba')); console.log(re.lastIndex);", ["[\n  \"a\"\n]", "2"]);
});
