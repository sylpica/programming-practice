import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ71 g02num レーン: G-02 ミューテーション監査の生存変異
// UC-G02-R28-01〜07（Python 数値意味論）の裁定用回帰テスト。
// 期待値はすべて実 CPython 3.12.3 で定義分離プローブ
// （ケース定義ファイルとエンジン実行を分離）により実測し、
// 現行エンジンの出力と全件一致を確認したもの。
// 各テストは対応する変異（P-01〜P-07）が注入されれば失敗する形で固定する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

test("UC-G02-R28-01 (P-01): 整数 // と % の異符号オペランドは床除算の符号規則に従う", async () => {
  assert.equal(await out1("print(-7 // 2, -7 % 2, 7 // -2, 7 % -2)"), "-4 1 -4 -1");
  assert.equal(await out1("print(7 // 2, 7 % 2, -7 // -2, -7 % -2, divmod(-7, 2), divmod(7, -2))"), "3 1 3 -1 (-4, 1) (-4, -1)");
  assert.equal(await out1("print(-8 // 3, -8 % 3, 8 // -3, 8 % -3)"), "-3 1 -3 -1");
});

test("UC-G02-R28-02 (P-02): 整数 % の剰余の符号は割る数に一致する", async () => {
  assert.equal(await out1("print(-7 % 2, 7 % -2, -7 % -2, 7 % 2)"), "1 -1 -1 1");
  assert.equal(await out1("print(-8 % 3, 8 % -3, -1 % 5, 1 % -5)"), "1 -1 4 -4");
});

test("UC-G02-R28-03 (P-03): float // の異符号時の商は床側へ調整される", async () => {
  assert.equal(await out1("print(-7.5 // 2, 7.5 // -2)"), "-4.0 -4.0");
  assert.equal(await out1("print(7.5 // 2, -7.5 // -2, -7.0 // 2, divmod(-7.5, 2), divmod(7.5, -2))"), "3.0 3.0 -4.0 (-4.0, 0.5) (-4.0, -0.5)");
});

test("UC-G02-R28-04 (P-04): float % の符号付きゼロは割る数の符号に従う", async () => {
  assert.equal(await out1("print(repr(4.0 % -2.0), repr(4.0 % 2.0), repr(-4.0 % -2.0))"), "-0.0 0.0 -0.0");
  assert.equal(await out1("print(repr(-4.0 % 2.0), repr(0.0 % -2.0), repr(-0.0 % 2.0))"), "0.0 -0.0 0.0");
});

test("UC-G02-R28-05 (P-05): 整数 ** は安全な基数（1/-1/0）の大きな指数でも正確に計算される", async () => {
  assert.equal(await out1("print(1 ** 5000, (-1) ** 5001, 0 ** 5000)"), "1 -1 0");
  assert.equal(await out1("print((-1) ** 5000, 1 ** 101, 0 ** 101, (-1) ** 101)"), "1 1 0 -1");
});

test("UC-G02-R28-06 (P-06): 大きなシフト数でも結果が安全な範囲なら具体値になる", async () => {
  assert.equal(await out1("print(0 << 2000, 5 >> 2000, -1 >> 2000)"), "0 0 -1");
  assert.equal(await out1("print(0 << 1001, 3 >> 1001, -8 >> 2000, 1 >> 2000)"), "0 0 -1 0");
});

test("UC-G02-R28-07 (P-07): 文字列繰り返しの中規模サイズ（1000超）は具体化される", async () => {
  assert.equal(await out1("print(len('ab' * 600), len('x' * 999))"), "1200 999");
  assert.equal(await out1("print(len('x' * 1001), len('ab' * 501), ('ab' * 600)[:4], ('ab' * 600)[-2:])"), "1001 1002 abab ab");
});
