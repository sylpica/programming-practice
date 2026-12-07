import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ72 G-06 レーン（G06-R29-01〜03）の回帰テスト。
// いずれも「誤ったテスト期待値が製品の誤挙動を固定していた」型の是正で、
// 期待値はすべて実 CPython 3.12.3（python3）の実走実測に基づく。
// 候補2件（G06-R29-C01／C02）は本レーンで「保持」と裁定した
// （C01: repr の印字可否は Unicode 版差の表現層差異で値自体は正しい。
//  C02: モジュールレベルの dir/globals/locals は UC-R16-02 で宣言済みの
//  モデル境界であり fix59 の保持ピンと一貫する）。保持ピンは変更しない。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const errKind = async (code, kind) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length > 0, "must stop: " + code);
  assert.match(es[0].message, new RegExp("^" + kind + "："), es[0].message);
  return es[0].message;
};

test("G06-R29-01: str.maketrans の文字列形の値はコードポイント", async () => {
  // 実 CPython 3.12.3 実測: {97: 98, 99: None} / {97: 65, 98: 66}
  assert.equal(await out1("print(str.maketrans('a', 'b', 'c'))"), "{97: 98, 99: None}");
  assert.equal(await out1("print(str.maketrans('ab', 'AB'))"), "{97: 65, 98: 66}");
  // 辞書形の値は実物どおりそのまま（文字列・整数・None）保持される
  assert.equal(await out1("print(str.maketrans({'a': 'XY'}))"), "{97: 'XY'}");
  assert.equal(await out1("print(str.maketrans({'a': 65, 'b': None}))"), "{97: 65, 98: None}");
  // 変換表としての利用（translate）は従来どおり一致する
  assert.equal(await out1("print('abc'.translate(str.maketrans('a', 'A', 'c')))"), "Ab");
  // UserString.maketrans（高度側）も同じコードポイント形で一致する
  assert.equal(await out1("from collections import UserString\nprint(UserString.maketrans('a', 'b', 'c'))"), "{97: 98, 99: None}");
});

test("G06-R29-02: float.fromhex は 0x 無し形も16進浮動小数として解釈する", async () => {
  // 実 CPython 3.12.3 実測: '1.5' -> 1.3125（1 + 5/16）, '1e2' -> 482.0（0x1e2）,
  // '1.5e2' -> 1.36767578125（e は16進数字）, '.8' -> 0.5, '1p2' -> 4.0
  assert.equal(await out1("print(float.fromhex('1.5'), float.fromhex('-1.5'))"), "1.3125 -1.3125");
  assert.equal(await out1("print(float.fromhex('1e2'), float.fromhex('1.5e2'))"), "482.0 1.36767578125");
  assert.equal(await out1("print(float.fromhex('.8'), float.fromhex('1p2'), float.fromhex('0x1.8p1'))"), "0.5 4.0 3.0");
  assert.equal(await out1("print(float.fromhex('0x1.8p+0'), float.fromhex('0x1.8'))"), "1.5 1.5");
  await errKind("print(float.fromhex('xyz'))", "ValueError");
  await errKind("print(float.fromhex('1.5.2'))", "ValueError");
});

test("G06-R29-03: object.__new__ の安全性 TypeError（組み込み型を祖先に持つクラス）", async () => {
  // 実 CPython 3.12.3 実測の文面どおり
  const m1 = await errKind("class I(int):\n    def __new__(cls, v): return object.__new__(cls)\nprint(I(5) + 1)", "TypeError");
  assert.ok(m1.includes("object.__new__(I) is not safe, use int.__new__()"), m1);
  const m2 = await errKind("class S(str):\n    def __new__(cls, v): return object.__new__(cls)\nprint(S('x'))", "TypeError");
  assert.ok(m2.includes("object.__new__(S) is not safe, use str.__new__()"), m2);
  const m3 = await errKind("class L(list):\n    def __new__(cls, v): return object.__new__(cls)\nprint(L([1]))", "TypeError");
  assert.ok(m3.includes("object.__new__(L) is not safe, use list.__new__()"), m3);
  // 組み込み型そのものへの直接形も TypeError
  const m4 = await errKind("print(object.__new__(int))", "TypeError");
  assert.ok(m4.includes("object.__new__(int) is not safe, use int.__new__()"), m4);
  // 途中がユーザー定義クラスなら、そのクラス名で案内する（実測どおり）
  const m5 = await errKind("class I(int): pass\nclass J(I):\n    def __new__(cls, v): return object.__new__(cls)\nprint(J(5))", "TypeError");
  assert.ok(m5.includes("object.__new__(J) is not safe, use I.__new__()"), m5);
});

test("G06-R29-03: object.__new__ の安全な形と super().__new__ は従来どおり働く", async () => {
  // 素のユーザー定義クラスでは object.__new__(cls) は正当（実測どおり）
  assert.equal(await out1("class W:\n    def __new__(cls, x):\n        obj = object.__new__(cls)\n        obj.x = x\n        return obj\nprint(W(3).x)"), "3");
  // ユーザー定義クラスのサブクラスも安全（祖先は object のみ）
  assert.equal(await out1("class A:\n    pass\nclass B(A):\n    def __new__(cls):\n        obj = object.__new__(cls)\n        obj.y = 7\n        return obj\nprint(B().y)"), "7");
  // super().__new__(cls, ...) は安全性検査の対象ではなく基底 __new__ への委譲
  assert.equal(await out1("class I(int):\n    def __new__(cls, v): return super().__new__(cls, v + 1)\nprint(I(5))"), "6");
  assert.equal(await out1("class S(str):\n    def __new__(cls, v): return super().__new__(cls, v.upper())\nprint(S('ab'))"), "AB");
});
