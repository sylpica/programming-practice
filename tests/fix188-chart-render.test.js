// バッチ188 レーン c（描画側）: RG-1671 目盛りオーバーフロー是正と
// RG-1670 折れ線カテゴリ軸対応の検証。
// 原則: 有限な値域では従来式とビット同一、非有限化する場合だけ安全な代替式。
import { test } from "node:test";
import assert from "node:assert/strict";
import { chartCommands } from "../js/core/chart-render.js";

const W = 600, H = 300;
const byOp = (cmds, op) => cmds.filter((c) => c.op === op);
const ticks = (cmds, axis) => byOp(cmds, "tick").filter((t) => t.axis === axis);
const spec = (type, points) => ({
  source: "test", type, title: null, xlabel: null, ylabel: null,
  series: [{ label: null, points }], note: null,
});

// 従来式（修正前の計算）の再現: 目盛りと範囲拡張。
const conventionalTicks = (min, max) => {
  const out = [];
  for (let i = 0; i < 5; i++) out.push(min + ((max - min) * i) / 4);
  return out;
};
const conventionalExpand = (min, max) => {
  if (min === max) return [min - 1, max + 1];
  const pad = (max - min) * 0.05;
  return [min - pad, max + pad];
};

// 全命令の全数値フィールドが有限で、目盛りラベルに Infinity/NaN を含まない。
function assertAllFinite(name, cmds) {
  const walk = (v, path) => {
    if (typeof v === "number")
      assert.ok(Number.isFinite(v), `${name}: ${path} = ${v}`);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === "object")
      for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`);
  };
  cmds.forEach((c, i) => walk(c, `cmd[${i}](${c.op})`));
  for (const c of byOp(cmds, "tick")) {
    assert.ok(!c.text.includes("Infinity"), `${name}: tick text ${c.text}`);
    assert.ok(!c.text.includes("NaN"), `${name}: tick text ${c.text}`);
  }
}

test("fix188 RG-1671: extreme ranges produce only finite commands", () => {
  // 境界の直上: span = 2.25e307 - (-2.26e307) = 4.51e307。
  // 有限だが MAX_VALUE/4 (=4.494...e307) を超え、従来式では span*4 が
  // オーバーフローして i=4 の目盛りが Infinity になる帯域。
  const spanAbove = 2.25e307 - (-2.26e307);
  assert.ok(Number.isFinite(spanAbove) && spanAbove > 4.5e307);
  assert.ok(spanAbove > Number.MAX_VALUE / 4);
  assert.ok(!Number.isFinite(spanAbove * 4));

  const cases = [
    ["bar [-1e308, 1e308]", spec("bar", [["a", -1e308], ["b", 1e308]])],
    ["bar span 4.51e307 (above boundary)", spec("bar", [["a", -2.26e307], ["b", 2.25e307]])],
    ["line [-1e308, 1e308]", spec("line", [[-1e308, -1e308], [1e308, 1e308]])],
    ["scatter [0, 1.7e308]", spec("scatter", [[0, 0], [1.7e308, 1.7e308]])],
    ["bar single 1.7e308", spec("bar", [["a", 1.7e308]])],
  ];
  for (const [name, s] of cases) assertAllFinite(name, chartCommands(s, W, H));

  // 極端値域でも目盛りは端点を含む単調列になる（bar [-1e308, 1e308]）。
  const yv = ticks(chartCommands(cases[0][1], W, H), "y").map((t) => t.value);
  assert.deepEqual(yv, [-1e308, -5e307, 0, 5e307, 1e308]);
});

test("fix188 RG-1671: just below the boundary, ticks match the conventional formula exactly", () => {
  // 境界の直下: span = 2.245e307 - (-2.245e307) = 4.49e307 < MAX_VALUE/4。
  // 従来式の全目盛りが有限になる帯域では、ビット同一でなければならない。
  const lo = -2.245e307, hi = 2.245e307;
  const span = hi - lo;
  assert.ok(Number.isFinite(span) && span < Number.MAX_VALUE / 4);
  assert.ok(Number.isFinite(span * 4));
  const cmds = chartCommands(spec("bar", [["a", lo], ["b", hi]]), W, H);
  assert.deepEqual(ticks(cmds, "y").map((t) => t.value), conventionalTicks(lo, hi));
});

test("fix188 RG-1671: normal specs keep conventional ticks exactly", () => {
  // line: x/y とも expandRange 後の範囲で従来式と完全一致。
  const line = chartCommands(spec("line", [[0, 0], [1, 1], [2, 4]]), W, H);
  assert.deepEqual(ticks(line, "x").map((t) => t.value),
    conventionalTicks(...conventionalExpand(0, 2)));
  assert.deepEqual(ticks(line, "y").map((t) => t.value),
    conventionalTicks(...conventionalExpand(0, 4)));
  // scatter: 負を含む範囲でも従来式と完全一致。
  const scatter = chartCommands(spec("scatter", [[-5, -2], [3, 7]]), W, H);
  assert.deepEqual(ticks(scatter, "x").map((t) => t.value),
    conventionalTicks(...conventionalExpand(-5, 3)));
  assert.deepEqual(ticks(scatter, "y").map((t) => t.value),
    conventionalTicks(...conventionalExpand(-2, 7)));
  // bar: y は 0 基準のデータ範囲で従来式と完全一致、x はカテゴリ。
  const bar = chartCommands(spec("bar", [["A", 10], ["B", 30]]), W, H);
  assert.deepEqual(ticks(bar, "y").map((t) => t.value), conventionalTicks(0, 30));
  assert.deepEqual(ticks(bar, "x").map((t) => t.text), ["A", "B"]);
  // 単独の大きな有限値（1e307）でも従来式と完全一致。
  const big = chartCommands(spec("bar", [["a", 1e307]]), W, H);
  assert.deepEqual(ticks(big, "y").map((t) => t.value), conventionalTicks(0, 1e307));
});

test("fix188 RG-1670: line with string categories uses a category axis", () => {
  const cmds = chartCommands(spec("line", [["a", 1], ["b", 3], ["c", 2]]), W, H);
  assert.equal(byOp(cmds, "segment").length, 2);
  const pts = byOp(cmds, "point");
  assert.equal(pts.length, 3);
  // x 目盛りは数値目盛りではなくカテゴリラベル（value も text も文字列）。
  const xt = ticks(cmds, "x");
  assert.deepEqual(xt.map((t) => t.value), ["a", "b", "c"]);
  assert.deepEqual(xt.map((t) => t.text), ["a", "b", "c"]);
  // point の dataX は元のカテゴリ文字列のまま、dataY は元の値。
  assert.deepEqual(pts.map((p) => p.dataX), ["a", "b", "c"]);
  assert.deepEqual(pts.map((p) => p.dataY), [1, 3, 2]);
  // 点の x はカテゴリインデックス位置で等間隔、目盛り位置と一致する。
  assert.ok(Math.abs((pts[1].x - pts[0].x) - (pts[2].x - pts[1].x)) < 1e-9);
  assert.deepEqual(pts.map((p) => p.x), xt.map((t) => t.x));
  // y 目盛りは数値のまま。
  assert.ok(ticks(cmds, "y").every((t) => typeof t.value === "number"));
});

test("fix188 RG-1670: numeric line keeps numeric x ticks; mixed line stays numeric", () => {
  const cmds = chartCommands(spec("line", [[0, 0], [1, 1], [2, 4]]), W, H);
  const xt = ticks(cmds, "x");
  assert.ok(xt.every((t) => typeof t.value === "number"));
  assert.deepEqual(xt.map((t) => t.value),
    conventionalTicks(...conventionalExpand(0, 2)));
  // 文字列と数値が混在する line は従来どおり数値扱い:
  // 文字列 x の点は有限フィルタで除外され、数値 x の点だけが残る。
  const mixed = chartCommands(spec("line", [["a", 1], [2, 3]]), W, H);
  const mpts = byOp(mixed, "point");
  assert.equal(mpts.length, 1);
  assert.equal(mpts[0].dataX, 2);
  assert.ok(ticks(mixed, "x").every((t) => typeof t.value === "number"));
});
