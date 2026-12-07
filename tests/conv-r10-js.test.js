// 収束判定ラウンド第9試行・JS レーン（CONV-R10-JS／修正バッチ53）の回帰テスト。
// 期待値は実 Node v24.22.1 の実測、または ECMA-262／MDN の一次仕様
// （Node v24.22.1 に未実装の Math.sumPrecise／Uint8Array Base64 系は
// 仕様・MDN で裁定）で固定した。対象は監査所見 JS-R9-01〜30 と
// 未確認候補 JS-UNV-01（MDN／ECMA-262 の FromBase64 で確定に転じた）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { referenceAdvanced } from "../js/types/javascript/reference-advanced.js";
import { templatesAdvanced } from "../js/types/javascript/templates-advanced.js";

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
const firstErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const errOf = (r) => {
  const e = firstErr(r);
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const expectJSOut = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};
const expectJSErr = async (code, category) => {
  const r = await runJS(code);
  const e = firstErr(r);
  assert.ok(e, code);
  if (category) assert.equal(e.category, category, code);
};

/* ---------- JS-R9-01：空文を本体に持つ制御文 ---------- */

test("r10-js 01: 空文の for／while／if 本体が後続文を取り込まない", async () => {
  await expectJSOut("let i = 0; for (; i < 3; i++) ; console.log(i);", ["3"]);
  await expectJSOut("while (false) ; console.log('ran');", ["ran"]);
  await expectJSOut("let x = 0; if (false) ; else x = 5; console.log(x);", ["5"]);
});

/* ---------- JS-R9-02：transfer／resize 後のビュー整合 ---------- */

test("r10-js 02: transfer 後の自動長 TypedArray は長さ0になる", async () => {
  await expectJSOut(
    "const ab = new ArrayBuffer(4); const ta = new Uint8Array(ab); ab.transfer(); console.log(ta.length, ta.byteLength, ta.byteOffset, ta[0]);",
    ["0 0 0 undefined"],
  );
});

test("r10-js 02: resize で範囲外になった固定長ビューは 0 を返し、DataView の読みは TypeError", async () => {
  await expectJSOut(
    "const ab = new ArrayBuffer(4, {maxByteLength: 8}); const ta = new Uint8Array(ab, 2, 2); ab.resize(1); console.log(ta.length, ta.byteLength, ta.byteOffset);",
    ["0 0 0"],
  );
  await expectJSErr(
    "const ab = new ArrayBuffer(4); const dv = new DataView(ab); ab.transfer(); console.log(dv.byteLength, dv.byteOffset);",
    "TypeError",
  );
  await expectJSOut(
    "const ab = new ArrayBuffer(4, {maxByteLength: 8}); const ta = new Uint8Array(ab); ab.resize(6); console.log(ta.length, ta.byteLength);",
    ["6 6"],
  );
});

/* ---------- JS-R9-03：正規表現の空マッチ前進と lastIndex 書戻し ---------- */

test("r10-js 03: Unicode モードの空マッチはコードポイント単位で進む", async () => {
  await expectJSOut(
    "console.log(JSON.stringify('😀'.match(RegExp('', 'gu'))));",
    ['["",""]'],
  );
});

test("r10-js 03: match／replace 後の lastIndex が実物どおりに戻る", async () => {
  await expectJSOut(
    "const r1 = RegExp('a', 'g'); r1.lastIndex = 2; 'aba'.match(r1); const r2 = RegExp('a', 'y'); r2.lastIndex = 2; const m = 'bba'.match(r2); console.log(r1.lastIndex, m ? m[0] : null, r2.lastIndex);",
    ["0 a 3"],
  );
  await expectJSOut(
    "const re = RegExp('a', 'g'); re.lastIndex = 2; 'aba'.replace(re, 'x'); console.log(re.lastIndex);",
    ["0"],
  );
});

/* ---------- JS-R9-04：疎配列の残余密化と封印済み疎配列の変更 ---------- */

test("r10-js 04: 分割代入の残余は穴が undefined に実体化した密配列になる", async () => {
  await expectJSOut(
    "const a=[1,,3,,5]; const [x,y,...r]=a; console.log(Object.keys(r).join(','), Object.hasOwn(r,'1'));",
    ["0,1,2 true"],
  );
});

test("r10-js 04: 封印・拡張不可の疎配列への穴書き込みメソッドは TypeError", async () => {
  await expectJSErr("const a=[1,,3]; Object.seal(a); a.fill(9);", "TypeError");
  await expectJSErr("const a=[1,,3]; Object.preventExtensions(a); a.fill(9);", "TypeError");
  await expectJSErr("const a=[3,,1]; Object.seal(a); a.sort();", "TypeError");
  await expectJSErr("const a=[1,,3]; Object.seal(a); a.splice(1,1,2);", "TypeError");
  await expectJSErr("const a=[1,,3,4]; Object.seal(a); a.copyWithin(0,2);", "TypeError");
});

/* ---------- JS-R9-05：モデル値の内部フィールド保護 ---------- */

test("r10-js 05: 内部フィールドの delete は無害、書き込みは無視される", async () => {
  // FIX95-A2F（(i) 類ピン更新）：Date(0) の2行は旧モデル（構築済み Date の
  // 内部フィールド time）前提だった。R33-15 是正後は Date() は未確定文字列
  // であり、delete 自体は無害でも後続の getTime() は文字列に存在せず
  // TypeError、未確定値へのプロパティ書き込みは「未確認」で名指し停止する。
  await expectJSErr("const d = Date(0); delete d.time; console.log(d.getTime());", "TypeError");
  await expectJSOut(
    "const m = new Map([['a', 1]]); console.log(delete m.entries, m.get('a'));",
    ["true 1"],
  );
  await expectJSOut(
    "const m = new Map([['a', 1]]); m.entries = []; console.log(m.size, m.get('a'));",
    ["1 1"],
  );
  await expectJSErr("const d = Date(0); d.time = 999; console.log(d.getTime());", "未確認");
  await expectJSOut(
    "const r = RegExp('a', 'g'); r.source = 'b'; r.flags = 'i'; console.log(r.source, r.flags);",
    ["a g"],
  );
});

/* ---------- JS-R9-06：Symbol.for レジストリの実行間分離と同一性 ---------- */

test("r10-js 06: レジストリは実行ごとにリセットされ、分岐跨ぎでも同一性が保たれる", async () => {
  await runJS("const s = Symbol.for('r10_iso_test'); s.leaked = 999;");
  await expectJSOut("const s = Symbol.for('r10_iso_test'); console.log(s.leaked);", ["undefined"]);
  await expectJSOut(
    "const s = Symbol.for('r10_k'); console.log(s === Symbol.for('r10_k'), Symbol.keyFor(s));",
    ["true r10_k"],
  );
});

/* ---------- JS-R9-07：buffer 参照と Symbol メソッド呼び出し ---------- */

test("r10-js 07: TypedArray の buffer は元の ArrayBuffer と同一", async () => {
  await expectJSOut(
    "const ab = new ArrayBuffer(4); const ta = new Uint8Array(ab); console.log(ta.buffer === ab);",
    ["true"],
  );
});

test("r10-js 07: obj[Symbol.x](...) 形のメソッド呼び出しが動く", async () => {
  // FIX95-A2F（(i) 類ピン更新）：旧ピンは Date(0) のモデル値が
  // [Symbol.toPrimitive]('number') で時刻値 0 を返すことを固定していた。
  // R33-15 是正後は Date() は未確定文字列であり、文字列の
  // [Symbol.toPrimitive] 呼び出しは説明に対応せず正直に停止する
  // （確定値を捏造しない）。
  await expectJSErr("console.log(Date(0)[Symbol.toPrimitive]('number'));", "エラー");
  await expectJSOut(
    "console.log(JSON.stringify(RegExp('a')[Symbol.match]('abc')));",
    ['["a"]'],
  );
  await expectJSOut("console.log(RegExp('a')[Symbol.replace]('abc', 'X'));", ["Xbc"]);
  await expectJSOut("console.log(RegExp('b')[Symbol.search]('abc'));", ["1"]);
  await expectJSOut(
    "console.log(JSON.stringify(RegExp('X')[Symbol.split]('aXbXc')));",
    ['["a","b","c"]'],
  );
});

/* ---------- JS-R9-08：パーサの不正構文受理の是正 ---------- */

test("r10-js 08: 括弧なし if・予約語の束縛・不正な後置演算は SyntaxError", async () => {
  await expectJSErr("if true { console.log(1); }", "SyntaxError");
  await expectJSErr("let true = 1;", "SyntaxError");
  await expectJSErr("true++;", "SyntaxError");
  await expectJSErr("const o = {true};", "SyntaxError");
  await expectJSErr("let let = 1;", "SyntaxError");
});

/* ---------- JS-R9-09：行終端（CR／U+2028）と行番号 ---------- */

test("r10-js 09: CR で終わるコメントは後続コードを飲み込まない", async () => {
  await expectJSOut("let x = 1; // c\rlet y = 2;\rconsole.log(x + y);", ["3"]);
});

test("r10-js 09: CR のみの改行でもエラー行番号が実物と一致する", async () => {
  const r = await runJS("let a = 1;\rlet b = 2;\rconsole.log(unknownVar);");
  const e = firstErr(r);
  assert.ok(e);
  assert.equal(e.category, "ReferenceError");
  assert.equal(e.line, 3);
});

/* ---------- JS-R9-10：分割代入宣言の TDZ ---------- */

test("r10-js 10: パターン宣言の前参照は外側変数でなく TDZ エラーになる", async () => {
  await expectJSErr("let x = 1; { console.log(x); let [x] = [2]; }", "ReferenceError");
  await expectJSErr("let x = 1; { console.log(x); let a = 0, [x] = [2]; }", "ReferenceError");
  await expectJSOut("let x = 1; { let [x] = [2]; console.log(x); } console.log(x);", ["2", "1"]);
});

/* ---------- JS-R9-11：Object.assign の変換と Throw 意味論 ---------- */

test("r10-js 11: 文字列ソースは UTF-16 コード単位、凍結への無書込は成功", async () => {
  await expectJSOut(
    "const o = Object.assign({}, '😀'); console.log(Object.keys(o).join(','));",
    ["0,1"],
  );
  await expectJSErr("const t = Object.preventExtensions({a:1}); Object.assign(t, {b:2});", "TypeError");
  await expectJSOut("const t = Object.freeze({a:1}); Object.assign(t, {}); console.log(t.a);", ["1"]);
});

/* ---------- JS-R9-12：反復可能プロトコルの整合 ---------- */

test("r10-js 12: WeakMap／WeakSet は反復可能でなく、Set／Map／TypedArray は反復可能", async () => {
  await expectJSOut("const ws = new WeakSet([{}]); console.log(Array.from(ws).length);", ["0"]);
  await expectJSErr("const ws = new WeakSet([{}]); console.log(new Set(ws).size);", "TypeError");
  await expectJSOut("const [a, b] = new Set([10, 20]); console.log(a, b);", ["10 20"]);
  await expectJSOut("const [a, b] = new Uint8Array([10, 20]); console.log(a, b);", ["10 20"]);
  await expectJSOut("const [a] = new Map([['k', 1]]); console.log(JSON.stringify(a));", ['["k",1]']);
  await expectJSOut("console.log(Math.sumPrecise(new Float64Array([1, 2, 3])));", ["6"]);
});

/* ---------- JS-R9-13：Symbol の暗黙変換は TypeError ---------- */

test("r10-js 13: Symbol の暗黙の ToString／ToNumber は TypeError", async () => {
  await expectJSErr("console.log(Number(Symbol('x')));", "TypeError");
  await expectJSErr("console.log(Math.abs(Symbol('x')));", "TypeError");
  await expectJSErr("console.log([Symbol('a')].join(','));", "TypeError");
  await expectJSErr("console.log([1,2].join(Symbol('a')));", "TypeError");
  await expectJSErr("console.log([Symbol('a')].toString());", "TypeError");
  await expectJSErr("console.log('a'.concat(Symbol('x')));", "TypeError");
  await expectJSErr("console.log(parseInt(Symbol('10')));", "TypeError");
  await expectJSErr("console.log(parseInt('10', Symbol('10')));", "TypeError");
  await expectJSErr("console.log(Number.parseInt('10', 16n));", "TypeError");
  await expectJSErr("console.log([Symbol('a'), Symbol('b')].sort());", "TypeError");
});

/* ---------- JS-R9-14：endsWith／includes の RegExp 引数 ---------- */

test("r10-js 14: endsWith／includes への RegExp 引数は TypeError", async () => {
  await expectJSErr("console.log('abc'.endsWith(RegExp('c')));", "TypeError");
  await expectJSErr("console.log('abc'.includes(RegExp('b')));", "TypeError");
});

/* ---------- JS-R9-15：flat の深さの整数化 ---------- */

test("r10-js 15: flat の深さは ToIntegerOrInfinity で整数化される", async () => {
  await expectJSOut(
    "console.log(JSON.stringify([1,[2,[3]]].flat(1.5)), JSON.stringify([1,[2]].flat(0.5)));",
    ["[1,2,[3]] [1,[2]]"],
  );
});

/* ---------- JS-R9-16：RegExp コンストラクタの source ---------- */

test("r10-js 16: 第1引数が RegExp のとき flags を付け替えても source は元のもの", async () => {
  await expectJSOut(
    "const r = RegExp(RegExp('abc', 'g'), 'i'); console.log(r.source, r.flags, r.test('ABC'));",
    ["abc i true"],
  );
});

/* ---------- JS-R9-17：数値キー正規化 ---------- */

test("r10-js 17: 16進・指数・BigInt 等の数値キーは10進文字列に正規化される", async () => {
  await expectJSOut(
    "const o = {0x10: 'a', 1e2: 'b', 0b101: 'c', 0o10: 'd', 10n: 'e'}; console.log(o[16], o[100], o[5], o[8], o[10]);",
    ["a b c d e"],
  );
  await expectJSOut("const {0x10: x} = {16: 'ok'}; console.log(x);", ["ok"]);
});

/* ---------- JS-R9-18：記述子ベースの整合性判定ほか ---------- */

test("r10-js 18: isFrozen／isSealed は記述子から判定する", async () => {
  await expectJSOut(
    "const o = {}; Object.defineProperty(o, 'a', {value:1, writable:false, configurable:false}); Object.preventExtensions(o); console.log(Object.isFrozen(o), Object.isSealed(o));",
    ["true true"],
  );
  await expectJSOut(
    "const a = Object.seal([1, 2]); console.log(Reflect.set(a, 'length', 0), a.length);",
    ["false 2"],
  );
  await expectJSOut(
    "console.log(Object.getOwnPropertyNames(AggregateError([1], 'm')).includes('errors'), Object.getOwnPropertyNames(SuppressedError(1,2,'m')).includes('error'));",
    ["true true"],
  );
  await expectJSOut(
    "const a = [1, 2]; a.foo = 3; console.log(Object.getOwnPropertyNames(a).join(','));",
    ["0,1,length,foo"],
  );
  await expectJSOut(
    "const d = Object.getOwnPropertyDescriptor(RegExp('a'), 'lastIndex'); console.log(d.configurable);",
    ["false"],
  );
});

/* ---------- JS-R9-19：ArrayBuffer の slice／transferToFixedLength ---------- */

test("r10-js 19: slice は固定長バッファを返し、transferToFixedLength は上限検査をしない", async () => {
  await expectJSOut(
    "const ab = new ArrayBuffer(4, {maxByteLength: 8}); const s = ab.slice(0, 2); console.log(s.resizable, s.maxByteLength);",
    ["false 2"],
  );
  await expectJSOut(
    "const ab = new ArrayBuffer(4, {maxByteLength: 8}); const t = ab.transferToFixedLength(10); console.log(t.byteLength, t.resizable);",
    ["10 false"],
  );
});

/* ---------- JS-R9-20：Date の >>> と文字列メソッドの変換済み引数 ---------- */

test("r10-js 20: Date の符号なし右シフトと padStart／repeat の引数変換", async () => {
  // FIX95-A2F（(i) 類ピン更新）：旧ピンは Date(100) を時刻値 100 のモデル値
  // として >>> や長さ変換が確定することを固定していた。R33-15 是正後は
  // Date() は現在日時の未確定文字列であり、数値変換を要する位置では
  // 未確定のまま伝播する（実 JS でも呼び出し形の結果は実行時の文字列で
  // あり、その数値化は実行時にしか決まらない）。
  await expectJSOut("console.log(Date(100) >>> 0);", ["実行時に決まる：現在の日時（実行時に決まります） >>> 0"]);
  await expectJSOut("console.log('a'.padStart(Date(4), '0'), 'a'.repeat(Date(3)));", ["実行時に決まる：String.prototype.padStartの引数による 実行時に決まる：String.prototype.repeatの引数による"]);
});

/* ---------- JS-R9-21：JSON.rawJSON の ToString と空白検査 ---------- */

test("r10-js 21: rawJSON は数値を受け付け、前後空白を拒否する", async () => {
  await expectJSOut("console.log(JSON.stringify({x: JSON.rawJSON(123)}));", ['{"x":123}']);
  await expectJSErr("console.log(JSON.stringify({x: JSON.rawJSON(' 123 ')}));", "SyntaxError");
});

/* ---------- JS-R9-22＋JS-UNV-01：Base64 のパディングと部分書き込み ---------- */

test("r10-js 22: toBase64 のパディングは omitPadding でのみ落ちる", async () => {
  await expectJSOut(
    "const u = new Uint8Array([104, 105]); console.log(u.toBase64({alphabet: 'base64url'}), u.toBase64({omitPadding: true}));",
    ["aGk= aGk"],
  );
  await expectJSOut(
    "const u = new Uint8Array(1); const r = u.setFromHex('deadbeef'); console.log(r.read, r.written, u[0]);",
    ["2 1 222"],
  );
});

test("r10-js unv01: fromBase64 の不正パディングと strict の余剰ビットは SyntaxError", async () => {
  await expectJSErr("console.log(Uint8Array.fromBase64('AA=').length);", "SyntaxError");
  await expectJSErr(
    "console.log(Uint8Array.fromBase64('AB==', {lastChunkHandling: 'strict'}).length);",
    "SyntaxError",
  );
  await expectJSOut("console.log(Uint8Array.fromBase64('AB==')[0]);", ["0"]);
});

/* ---------- JS-R9-23：\\0＋数字は NUL＋数字の2文字にしない ---------- */

test("r10-js 23: \\01 は8進エスケープとして名指し停止し、\\08 は NUL＋8 になる", async () => {
  const r = await runJS("const s = '\\01'; console.log(s.length);");
  assert.ok(firstErr(r), "\\01 は誤変換せず停止する");
  await expectJSOut("console.log('\\08'.length, '\\08'.charCodeAt(0), '\\08'.charCodeAt(1));", ["2 0 56"]);
});

/* ---------- JS-R9-24：DOM の textContent と querySelector ---------- */

test("r10-js 24: textContent への undefined 代入は空文字列、壊れたセレクターは SyntaxError", async () => {
  await expectJSOut(
    "const p = document.createElement('p'); p.textContent = 'hi'; p.textContent = undefined; console.log(JSON.stringify(p.textContent));",
    ['""'],
  );
  await expectJSErr("console.log(document.querySelector('#name, ???'));", "SyntaxError");
});

/* ---------- JS-R9-25：改行跨ぎの式継続（ASI） ---------- */

test("r10-js 25: 行頭の [ ／ . ／ ( は前の式を継続する", async () => {
  await expectJSOut("let a = [10, 20]\n[0];\nconsole.log(a);", ["10"]);
  await expectJSOut("let s = 'abc'\n.toUpperCase();\nconsole.log(s);", ["ABC"]);
  await expectJSOut("console.log(Math.abs\n(-5));", ["5"]);
});

/* ---------- JS-R9-26：無変化の変更メソッド ---------- */

test("r10-js 26: 封印配列の無変化 push／unshift／pop／shift は成功する", async () => {
  await expectJSOut(
    "const a = Object.seal([1]); const b = Object.seal([]); console.log(a.push(), a.unshift(), b.pop(), b.shift());",
    ["1 1 undefined undefined"],
  );
});

/* ---------- JS-R9-27：-0 の順序と正規化 ---------- */

test("r10-js 27: TypedArray ソートで -0 が先、Map／Set の -0 は +0 に正規化", async () => {
  await expectJSOut(
    "const a = new Float64Array([0, -0]); a.sort(); console.log(Object.is(a[0], -0));",
    ["true"],
  );
  await expectJSOut(
    "console.log(Object.is(Array.from(new Set([-0]))[0], 0), Object.is(Array.from(new Map([[-0, 1]]))[0][0], 0));",
    ["true true"],
  );
});

/* ---------- JS-R9-28：delete のエキゾチック意味論と String.raw ---------- */

test("r10-js 28: 文字列添字・TypedArray 添字・lastIndex の delete", async () => {
  await expectJSOut("console.log(delete 'abc'[0], delete 'abc'[5]);", ["false true"]);
  await expectJSOut(
    "const ta = new Uint8Array([1]); const r = RegExp('a'); console.log(delete ta[0], delete r.lastIndex);",
    ["false false"],
  );
  await expectJSOut("console.log(String.raw({raw: 'ab'}, 1));", ["a1b"]);
});

/* ---------- JS-R9-29：最上位 let の予約名 ---------- */

test("r10-js 29: 最上位の let undefined は SyntaxError、ブロック内は可", async () => {
  await expectJSErr("let undefined = 5;", "SyntaxError");
  await expectJSOut("{ let undefined = 5; console.log(undefined); }", ["5"]);
});

/* ---------- JS-R9-30：リファレンス文面とテンプレート refs ---------- */

test("r10-js 30: リファレンスの % 閉じ・Symbol 構文・obj[Symbol] 記法が正しい", () => {
  const names = referenceAdvanced.map((r) => r.name);
  assert.equal(new Set(names).size, names.length, "項目名に重複がない");
  assert.ok(names.includes("%TypedArray%.prototype"), "%TypedArray%.prototype がある");
  assert.ok(names.includes("%TypedArray.prototype%"), "%TypedArray.prototype% がある");
  assert.ok(names.includes("%TypedArray%.BYTES_PER_ELEMENT"));
  assert.ok(names.includes("%TypedArray%.prototype.BYTES_PER_ELEMENT"));
  for (const r of referenceAdvanced) {
    assert.ok(!String(r.syntax).includes(".[Symbol."), r.name);
    assert.ok(!String(r.example).includes(".[Symbol."), r.name);
  }
  const iter = referenceAdvanced.find((r) => r.name === "Symbol.iterator");
  assert.equal(iter.syntax, "Symbol.iterator");
  const mapSet = referenceAdvanced.find((r) => r.name === "Map.prototype.set");
  assert.match(mapSet.returns, /undefined/);
  assert.match(mapSet.description, /undefined/);
});

test("r10-js 30: js-adv-map-set テンプレートの refs に重複がない", () => {
  const t = templatesAdvanced.find((x) => x.id === "js-adv-map-set");
  assert.ok(t);
  assert.equal(new Set(t.refs).size, t.refs.length);
});
