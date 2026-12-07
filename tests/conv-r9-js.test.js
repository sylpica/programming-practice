// 収束判定ラウンド第8試行・JS レーン（CONV-R9-JS）の回帰テスト。
// 期待値は全て実 Node v24 の実測（node -e の直接実行）と突合して固定した。
// 対象の新規欠陥是正は1家族：疎配列の穴の存在意味論がコピー系メソッドで
// 実物と逆になっていた。
//  (a) concat：実物は HasProperty のある添字だけを複写し穴を保持するが、
//      アプリはホストのスプレッド／push(...a) で穴を undefined に
//      実体化していた（Object.keys・indexOf の存在意味論が乖離）。
//      添字単位で存在を確認しながら複写するようにした。
//  (b) toSorted／toSpliced／with：実物は全添字を CreateDataProperty
//      で書き込むため穴も undefined の要素として実体化し結果は密に
//      なるが、アプリは穴を保持していた（toSorted は末尾を穴のまま、
//      with／toSpliced は slice の穴保持を引き継いでいた）。返す前に
//      全添字を実体化するようにした。その場ソート（sort）は実物
//      どおり末尾が穴のままであることも対で固定する。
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
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const expectJSOut = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};

/* ---------- (a) concat は穴を保持する ---------- */

test("conv-r9-js concat: レシーバの穴は結果でも穴のまま", async () => {
  await expectJSOut(
    "const a=[1,,3]; const b=a.concat([4]); console.log(b.length); console.log(Object.keys(b).join(',')); console.log(b.indexOf(undefined)); console.log(b.indexOf(3));",
    ["4", "0,2,3", "-1", "2"],
  );
});

test("conv-r9-js concat: 引数配列の穴と delete で生じた穴も保持する", async () => {
  await expectJSOut(
    "const a=[1,2,3]; delete a[0]; const b=a.concat([9]); console.log(Object.keys(b).join(',')); const c=[4].concat([1,,3]); console.log(Object.keys(c).join(','));",
    ["1,2,3", "0,1,3"],
  );
});

test("conv-r9-js concat: 引数なしと自己連結でも穴を保持する", async () => {
  await expectJSOut(
    "const a=[1,,3]; console.log(Object.keys(a.concat()).join(',')); const b=a.concat(a); console.log(b.length); console.log(Object.keys(b).join(','));",
    ["0,2", "6", "0,2,3,5"],
  );
});

test("conv-r9-js concat: 密な配列の連結は従来どおり", async () => {
  await expectJSOut(
    "console.log([1,2].concat([3], 4, [5,[6]]).length); console.log(['a'].concat('b').join(','));",
    ["6", "a,b"],
  );
});

/* ---------- (b) toSorted／toSpliced／with は密化する ---------- */

test("conv-r9-js toSorted: 穴は undefined の要素として末尾に実体化する", async () => {
  await expectJSOut(
    "const a=[3,,1]; const b=a.toSorted(); console.log(b.length); console.log(Object.keys(b).join(',')); console.log(b[0], b[1], b[2]);",
    ["3", "0,1,2", "1 3 undefined"],
  );
});

test("conv-r9-js toSorted: undefined 要素と穴の混在でも密になる", async () => {
  await expectJSOut(
    "const a=[undefined,,1]; const b=a.toSorted(); console.log(b.length); console.log(Object.keys(b).join(','));",
    ["3", "0,1,2"],
  );
});

test("conv-r9-js sort: その場ソートは末尾が穴のまま（toSorted との対比）", async () => {
  await expectJSOut(
    "const a=[undefined,,1]; a.sort(); console.log(a.length); console.log(Object.keys(a).join(','));",
    ["3", "0,1"],
  );
});

test("conv-r9-js with: 置換位置以外の穴も実体化する", async () => {
  await expectJSOut(
    "const a=[1,,3]; const w=a.with(0, 9); console.log(Object.keys(w).join(',')); const w2=a.with(2, 9); console.log(Object.keys(w2).join(',')); console.log(w2[1]);",
    ["0,1,2", "0,1,2", "undefined"],
  );
});

test("conv-r9-js toSpliced: 挿入・引数なしのどちらの結果も密になる", async () => {
  await expectJSOut(
    "const a=[1,,3]; const b=a.toSpliced(1, 0, 9); console.log(b.length); console.log(Object.keys(b).join(',')); const c=a.toSpliced(); console.log(c.length); console.log(Object.keys(c).join(','));",
    ["4", "0,1,2,3", "3", "0,1,2"],
  );
});

test("conv-r9-js toSpliced: 密な配列の差し替えは従来どおり", async () => {
  await expectJSOut(
    "console.log([1,2,3].toSpliced(1, 1, 9, 8).join(',')); console.log([1,2,3].toSpliced(-2, 1).join(','));",
    ["1,9,8,3", "1,3"],
  );
});
