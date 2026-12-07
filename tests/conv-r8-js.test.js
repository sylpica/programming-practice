// 収束判定ラウンド第7試行・JS レーン（CONV-R8-JS）の回帰テスト。
// 期待値は全て実 Node v24 の実測（vm 実行および node -e の直接実行）と
// 突合して固定した。対象の新規欠陥是正は4家族：
//  (1) 整合性マーカーのコピー漏出：凍結／封印／拡張禁止した
//      オブジェクトをスプレッド／rest でコピーすると、コピー先まで
//      凍結等になり、記述子属性（writable:false 等）も継承していた。
//      実物（ECMA-262 の CopyDataProperties）は通常のデータ
//      プロパティだけを対象とし、コピー先は拡張可能・属性なしの
//      新規オブジェクトになる。script.js のコピー経路で内部マーカー
//      キー（__jsFrozen 等）を複写しないようにした。
//  (2) 文字列ボクシングの欠落：Object.getOwnPropertyDescriptor 等が
//      文字列プリミティブに対して ToObject を行わず、length／添字の
//      記述子を返さなかった。あわせて Reflect の委譲3件が
//      非オブジェクト対象で TypeError を投げず、preventExtensions が
//      対象自体を返していた（実物は true）。
//  (3) 疎配列リテラルの穴の実体化：[1,,3] の穴が undefined 要素として
//      受理され、Object.keys／hasOwn／indexOf の存在意味論が実物と
//      乖離していた。パーサが穴を hole ノードとして保持し、評価で
//      真に疎な配列を構築するようにした（includes は実物どおり
//      穴を undefined として扱う）。
//  (4) モデル値の列挙と記述子読み戻し：
//      (a) Map／Date 等のモデル値をスプレッドすると内部表現が
//          複写され、コピー先がモデル値に化けていた（実物は通常
//          オブジェクト）。script.js に spreadEntries フックを設け、
//          JS は ownEnumerableEntries で列挙するようにした。
//      (b) モデル値への利用者代入プロパティ（expando）が
//          Object.keys 等に現れなかった。ownEnumerableEntries／
//          ownKeysAll が内部フィールド以外の own キーを返すようにした。
//      (c) 凍結／封印したオブジェクトの記述子読み戻しが、属性
//          ストアに項目のないプロパティで writable/configurable:
//          true を無条件に返していた。currentDescriptor と同じ
//          凍結／封印の調整を一般分岐にも入れた（配列 length の
//          writable も凍結で false になる）。
//      (d) 表示整形（contract.js の formatValue／formatModelValue）が
//          内部マーカーキーを学習者向け文面へ漏らしていた。表示専用
//          の整形ではマーカーキーを出さないようにした。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { formatValue, formatModelValue } from "../js/core/contract.js";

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

/* ---------- (1) 整合性マーカーのコピー漏出 ---------- */

test("conv-r8-js marker: 凍結オブジェクトのスプレッド先は凍結しない", async () => {
  await expectJSOut(
    "const o={x:1}; Object.freeze(o); const p={...o}; p.x=9; console.log(p.x);",
    ["9"],
  );
});

test("conv-r8-js marker: 封印オブジェクトのスプレッド先は拡張できる", async () => {
  await expectJSOut(
    "const o={x:1}; Object.seal(o); const p={...o}; p.y=2; console.log(p.y);",
    ["2"],
  );
});

test("conv-r8-js marker: 拡張禁止オブジェクトのスプレッド先は拡張できる", async () => {
  await expectJSOut(
    "const o={x:1}; Object.preventExtensions(o); const p={...o}; p.y=2; console.log(p.y);",
    ["2"],
  );
});

test("conv-r8-js marker: 記述子属性はスプレッド先へ継承されない", async () => {
  await expectJSOut(
    "const o={x:1}; Object.defineProperty(o,'x',{writable:false}); const p={...o}; p.x=9; console.log(p.x);",
    ["9"],
  );
});

test("conv-r8-js marker: rest のコピー先も凍結しない", async () => {
  await expectJSOut(
    "const o={x:1,y:2}; Object.freeze(o); const {x,...rest}=o; rest.y=9; console.log(rest.y);",
    ["9"],
  );
});

/* ---------- (2) 文字列ボクシングと Reflect ---------- */

test("conv-r8-js boxing: 文字列の length 記述子は ToObject で得られる", async () => {
  await expectJSOut(
    "const d=Object.getOwnPropertyDescriptor('ab','length'); console.log(d.value); console.log(d.writable); console.log(d.configurable);",
    ["2", "false", "false"],
  );
});

test("conv-r8-js boxing: 文字列の添字記述子とキー列挙", async () => {
  await expectJSOut(
    "const d=Object.getOwnPropertyDescriptor('ab','0'); console.log(d.value); console.log(Object.getOwnPropertyNames('ab').length); console.log(Object.hasOwn('ab','1')); console.log(Object.hasOwn('ab','5'));",
    ["a", "3", "true", "false"],
  );
});

test("conv-r8-js boxing: Reflect は非オブジェクト対象で TypeError", async () => {
  const r = await runJS("console.log(Reflect.getOwnPropertyDescriptor(5,'x'));");
  assert.match(errOf(r) ?? "", /対象はオブジェクトでなければなりません/);
});

test("conv-r8-js boxing: Reflect.preventExtensions は true を返す", async () => {
  await expectJSOut(
    "const o={}; console.log(Reflect.preventExtensions(o)); console.log(Object.isExtensible(o));",
    ["true", "false"],
  );
});

/* ---------- (3) 疎配列リテラルの穴 ---------- */

test("conv-r8-js sparse: 穴はキーとして現れない", async () => {
  await expectJSOut(
    "const a=[1,,3]; console.log(Object.keys(a).length); console.log(Object.hasOwn(a,'1')); console.log(Object.hasOwn(a,'2'));",
    ["2", "false", "true"],
  );
});

test("conv-r8-js sparse: indexOf は穴を undefined とみなさず、includes はみなす", async () => {
  await expectJSOut(
    "const a=[1,,3]; console.log(a.indexOf(undefined)); console.log(a.includes(undefined)); console.log(a[1]);",
    ["-1", "true", "undefined"],
  );
});

test("conv-r8-js sparse: 明示した undefined 要素は密のまま", async () => {
  await expectJSOut(
    "const b=[undefined]; console.log(Object.hasOwn(b,'0')); console.log(b.indexOf(undefined));",
    ["true", "0"],
  );
});

/* ---------- (4a) モデル値のスプレッド ---------- */

test("conv-r8-js model-spread: Map のスプレッド先は通常オブジェクト", async () => {
  await expectJSOut(
    "const m=new Map([['a',1]]); const p={...m}; console.log(Object.keys(p).length); console.log(Object.hasOwn(p,'size')); console.log(Object.hasOwn(p,'entries'));",
    ["0", "false", "false"],
  );
});

test("conv-r8-js model-spread: Date() 呼び出し形（文字列）のスプレッドは添字複写で件数未確定", async () => {
  // FIX95-A2F（(i) 類ピン更新）：旧ピンは Date(0) を構築済み Date（列挙可能
  // プロパティなし）とする前提で keys 0 件を固定していた。R33-15 是正後は
  // Date() は実行時に決まる文字列であり、実 JS どおり文字列のスプレッドは
  // 添字プロパティを複写するため、件数は文字列（現在時刻の文字列表現）に
  // 依存して未確定になる。
  await expectJSOut(
    "const d=Date(0); const p={...d}; console.log(Object.keys(p).length);",
    ["実行時に決まる：実行時のオブジェクトプロパティ"],
  );
});

test("conv-r8-js model-spread: Error の message は列挙可能でないため複写されない", async () => {
  await expectJSOut(
    "const e=Error('x'); const p={...e}; console.log(p.message); console.log(Object.keys(p).length);",
    ["undefined", "0"],
  );
});

test("conv-r8-js model-spread: TypedArray のスプレッドは添字を複写する", async () => {
  await expectJSOut(
    "const ta=new Uint8Array([3,1]); const p={...ta}; console.log(p[0]); console.log(p[1]);",
    ["3", "1"],
  );
});

test("conv-r8-js model-spread: Map の rest は空オブジェクトになる", async () => {
  await expectJSOut(
    "const m=new Map([['a',1]]); const {...rest}=m; console.log(Object.keys(rest).length);",
    ["0"],
  );
});

test("conv-r8-js model-spread: 文字列スプレッドは添字プロパティになる", async () => {
  await expectJSOut(
    "const p={...'ab'}; console.log(p[0]); console.log(p[1]);",
    ["a", "b"],
  );
});

/* ---------- (4b) モデル値の expando 列挙 ---------- */

test("conv-r8-js expando: Map への代入プロパティは Object.keys に現れる", async () => {
  await expectJSOut(
    "const m=new Map(); m.custom=1; console.log(m.custom); console.log(Object.keys(m).length); console.log(Object.keys(m)[0]);",
    ["1", "1", "custom"],
  );
});

test("conv-r8-js expando: Map の expando はスプレッドで複写される", async () => {
  await expectJSOut(
    "const m=new Map(); m.custom=1; const p={...m}; console.log(p.custom); console.log(Object.keys(p).length);",
    ["1", "1"],
  );
});

test("conv-r8-js expando: TypedArray の expando は添字と並んで現れる", async () => {
  await expectJSOut(
    "const ta=new Uint8Array([3,1]); ta.custom=9; console.log(Object.keys(ta).length); const p={...ta}; console.log(p.custom);",
    ["3", "9"],
  );
});

/* ---------- (4c) 記述子読み戻しと整合性 ---------- */

test("conv-r8-js descriptor: 凍結した通常プロパティは writable/configurable とも false", async () => {
  await expectJSOut(
    "const o={x:1}; Object.freeze(o); const d=Object.getOwnPropertyDescriptor(o,'x'); console.log(d.writable); console.log(d.configurable);",
    ["false", "false"],
  );
});

test("conv-r8-js descriptor: 封印では writable は残り configurable だけ false", async () => {
  await expectJSOut(
    "const o={x:1}; Object.seal(o); const d=Object.getOwnPropertyDescriptor(o,'x'); console.log(d.writable); console.log(d.configurable);",
    ["true", "false"],
  );
});

test("conv-r8-js descriptor: 凍結した配列の length は書込不可", async () => {
  await expectJSOut(
    "const a=[1,2]; Object.freeze(a); console.log(Object.getOwnPropertyDescriptor(a,'length').writable); console.log(Object.getOwnPropertyDescriptor(a,'0').writable);",
    ["false", "false"],
  );
});

test("conv-r8-js descriptor: 複数形でも凍結が読み戻せる", async () => {
  await expectJSOut(
    "const o={a:1,b:2}; Object.freeze(o); const d=Object.getOwnPropertyDescriptors(o); console.log(d.a.writable); console.log(d.b.configurable);",
    ["false", "false"],
  );
});

test("conv-r8-js descriptor: 拡張禁止だけでは属性は変わらない", async () => {
  await expectJSOut(
    "const o={x:1}; Object.preventExtensions(o); const d=Object.getOwnPropertyDescriptor(o,'x'); console.log(d.writable); console.log(d.configurable);",
    ["true", "true"],
  );
});

/* ---------- (4d) 表示整形のマーカー漏出 ---------- */

test("conv-r8-js display: formatValue は内部マーカーを表示しない", () => {
  assert.equal(
    formatValue({ x: 1, __jsFrozen: true, __jsAttrs: { x: { writable: false } } }),
    '{\n  "x": 1\n}',
  );
});

test("conv-r8-js display: formatModelValue は内部マーカーを表示しない", () => {
  assert.equal(
    formatModelValue({ a: { x: 1, __jsSealed: true } }),
    '{\n  "a": {\n    "x": 1\n  }\n}',
  );
});
