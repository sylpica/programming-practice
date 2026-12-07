import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ89 クラスタA1 XFUNC-CFN 家族（F14-CFN-01）の固定テスト。
// 捕捉できない pv 条件のジェネレータを変換関数へ渡しても虚偽 TypeError で
// 停止せず、未確定へ倒れること。実 CPython 3.12.3 で全形が正常実行される
// ことを全世界列挙で確認済み。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const unkNoErr = async (code) => {
  const o = await out1(code);
  assert.ok(o.includes("実行時に決まる"), code + " -> " + o);
};
const P = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix89-cfn-01 変換消費者が虚偽 TypeError で停止しない", async () => {
  await unkNoErr(P + "print(list(v for v in [1, 2, 3] if v == x or v == 1))");
  await unkNoErr(P + "print(tuple(v for v in [1, 2, 3] if v < x))");
  await unkNoErr(P + "print(set(v for v in [1, 2, 3] if v == x or v == 1))");
  await unkNoErr(P + "print(dict((v, v) for v in [1, 2, 3] if v == x or v == 1))");
  await unkNoErr(P + "print(list(v for v in [1, 2, 3] if v >= x))");
  await unkNoErr(P + "print(list(v for v in [1, 2, 3] if not (v == x or v == 1)))");
});

test("fix89-cfn-01 補完：dict 消費者の範囲述語・not-or 形も未確定へ倒れる", async () => {
  // Verify-A1 検出の残存3セル。是正前は filterCapture の合計捕捉が要素の組へ
  // binOp('+') を試みて送出し、虚偽 TypeError（int と tuple の間では「+」は
  // 使えません）で停止していた。実 CPython 3.12.3 では全世界で正常実行され
  // 世界依存（未確定が正解）であることを全世界列挙で確認済み。
  await unkNoErr(P + "print(dict((v, v) for v in [1, 2, 3] if v < x))");
  await unkNoErr(P + "print(dict((v, v) for v in [1, 2, 3] if v >= x))");
  await unkNoErr(P + "print(dict((v, v) for v in [1, 2, 3] if not (v == x or v == 1)))");
  // 第2経路：ジェネレータを変数へ束縛してから dict() へ渡す形
  await unkNoErr(P + "g = ((v, v) for v in [1, 2, 3] if v < x)\nprint(dict(g))");
  await unkNoErr(P + "g = ((v, v) for v in [1, 2, 3] if v >= x)\nprint(dict(g))");
  await unkNoErr(P + "g = ((v, v) for v in [1, 2, 3] if not (v == x or v == 1))\nprint(dict(g))");
  // 同一サブ機構の隣接形（組要素の内包・非数値キー形）も虚偽 TypeError にしない
  await unkNoErr(P + "print(list((v, v) for v in [1, 2, 3] if v < x))");
  await unkNoErr(P + "print([(v, v) for v in [1, 2, 3] if v < x])");
  await unkNoErr(P + "print(dict((str(v), v) for v in [1, 2, 3] if v < x))");
});

test("fix89-cfn-01 補完の保持：dict 内包・具体値・実 TypeError は従来どおり", async () => {
  await unkNoErr(P + "print({v: v for v in [1, 2, 3] if v < x})");
  await unkNoErr(P + "print({v: v for v in [1, 2, 3] if not (v == x or v == 1)})");
  const o = await out1("print(dict((v, v) for v in [1, 2, 3] if v < 2))");
  assert.equal(o, "{1: 1}");
  const r = await run("print(dict(5))");
  assert.ok(errors(r).length > 0);
  assert.ok(JSON.stringify(errors(r)).includes("TypeError"));
  const r2 = await run("print(dict(v for v in [1, 2, 3]))");
  assert.ok(errors(r2).length > 0);
  assert.ok(JSON.stringify(errors(r2)).includes("TypeError"));
});

test("fix89-cfn-01 保持：実 TypeError と捕捉できる形は従来どおり", async () => {
  const r = await run("print(list(5))");
  assert.ok(errors(r).length > 0);
  assert.ok(JSON.stringify(errors(r)).includes("TypeError"));
  const o = await out1(P + "print(list(v for v in [1, 2, 3] if v == x))");
  assert.ok(o.includes("実行時に決まる"));
});
