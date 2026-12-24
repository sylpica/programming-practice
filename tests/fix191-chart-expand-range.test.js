// バッチ191 RG-1673 是正: chart-render の expandRange 同値分岐が、
// 1軸の全値が同値の巨大値 v（v-1===v かつ v+1===v）だけからなる場合に
// 丸めで [v, v] に潰れて span=0 となり、sx/sy が 0/0=NaN になって描画
// 命令に NaN 座標が混入した欠陥（N81D-001）の回帰テスト。
// 是正方針: 従来式 [min-1, max+1] で実際に広がる範囲ではビット同一を
// 守り、広がらない場合に限り |v| 比（5%）の拡大へ切り替える。
import { test } from "node:test";
import assert from "node:assert/strict";
import { chartCommands } from "../js/core/chart-render.js";

const W = 600, H = 300;
// プロット領域（chart-render の MARGIN: left 52, right 16, top 30, bottom 38）
const PLOT = { left: 52, right: W - 16, top: 30, bottom: H - 38 };
const byOp = (cmds, op) => cmds.filter((c) => c.op === op);
const ticks = (cmds, axis) => byOp(cmds, "tick").filter((t) => t.axis === axis);
const spec = (type, points) => ({
  source: "test", type, title: null, xlabel: null, ylabel: null,
  series: [{ label: null, points }], note: null,
});

// 従来式（修正前）の再現: 同値分岐は [v-1, v+1]、目盛りは等間隔5点。
const conventionalExpandEqual = (v) => [v - 1, v + 1];
const conventionalTicks = (min, max) => {
  const out = [];
  for (let i = 0; i < 5; i++) out.push(min + ((max - min) * i) / 4);
  return out;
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

// 境界値の分類（第81試行 §5 裁定13・レジスタ RG-1673 の確定条件）:
// - COLLAPSE: v-1===v かつ v+1===v（従来式が [v, v] に潰れる）
// - EXPANDS:  それ以外（従来式が span>0 に広がる。片側だけ潰れる場合を含む）
const V53 = 2 ** 53;
const V54 = 2 ** 54;
const COLLAPSE_VALUES = [
  V53 + 4, -(V53 + 4), // 2^53<=|v|<2^54 で 4の倍数のときだけ潰れる
  V54, -V54,           // |v|>=2^54 では全値が潰れる
  2 ** 60, -(2 ** 60),
  Number.MAX_VALUE, -Number.MAX_VALUE,
];
const EXPANDS_VALUES = [
  5, -7, 0,            // 通常の同値
  V53, -V53,           // v+1 は潰れるが v-1 が広がる（span=1）
  V53 + 2, -(V53 + 2), // 2^53 帯域でも 4の倍数でない値は潰れない
];

test("fix191 RG-1673: boundary classification premise holds", () => {
  for (const v of COLLAPSE_VALUES) {
    assert.equal(v - 1, v, `v=${v}: v-1 should round back to v`);
    assert.equal(v + 1, v, `v=${v}: v+1 should round back to v`);
    const [lo, hi] = conventionalExpandEqual(v);
    assert.equal(hi - lo, 0, `v=${v}: conventional range must collapse`);
  }
  for (const v of EXPANDS_VALUES) {
    const [lo, hi] = conventionalExpandEqual(v);
    assert.ok(hi - lo > 0, `v=${v}: conventional range must expand`);
  }
});

test("fix191 RG-1673: collapsing same-value axes produce only finite commands", () => {
  for (const v of COLLAPSE_VALUES) {
    const cases = [
      [`line x=v=${v}`, spec("line", [[v, 1], [v, 2]])],
      [`line y=v=${v}`, spec("line", [[1, v], [2, v]])],
      [`line both axes v=${v}`, spec("line", [[v, v], [v, v]])],
      [`line single point v=${v}`, spec("line", [[v, v]])],
      [`scatter x=v=${v}`, spec("scatter", [[v, 1], [v, 2]])],
      [`scatter y=v=${v}`, spec("scatter", [[1, v], [2, v]])],
      [`scatter single point v=${v}`, spec("scatter", [[v, v]])],
      [`cat line y=v=${v}`, spec("line", [["A", v], ["B", v]])],
      [`bar y=v=${v} (0-anchor, was never affected)`, spec("bar", [["A", v]])],
    ];
    for (const [name, s] of cases) {
      const cmds = chartCommands(s, W, H);
      assertAllFinite(name, cmds);
      // 点はプロット領域の中（端を含む）に描かれる。
      for (const p of byOp(cmds, "point")) {
        assert.ok(p.x >= PLOT.left && p.x <= PLOT.right,
          `${name}: point x=${p.x} outside plot`);
        assert.ok(p.y >= PLOT.top && p.y <= PLOT.bottom,
          `${name}: point y=${p.y} outside plot`);
      }
      // 目盛りは単調増加（span>0 の証拠）で、対象値 v を含む範囲にある。
      for (const axis of ["x", "y"]) {
        const vals = ticks(cmds, axis).map((t) => t.value)
          .filter((x) => typeof x === "number");
        for (let i = 1; i < vals.length; i++)
          assert.ok(vals[i] > vals[i - 1],
            `${name}: ${axis} ticks not strictly increasing: ${vals}`);
      }
    }
    // 対象軸の目盛り範囲は v を含む。
    const yTicks = ticks(chartCommands(spec("scatter", [[1, v]]), W, H), "y")
      .map((t) => t.value);
    assert.ok(yTicks[0] <= v && v <= yTicks[yTicks.length - 1],
      `v=${v}: y ticks ${yTicks} must bracket v`);
    const xTicks = ticks(chartCommands(spec("scatter", [[v, 1]]), W, H), "x")
      .map((t) => t.value);
    assert.ok(xTicks[0] <= v && v <= xTicks[xTicks.length - 1],
      `v=${v}: x ticks ${xTicks} must bracket v`);
  }
});

test("fix191 RG-1673: ranges that conventionally expand stay bit-identical", () => {
  for (const v of EXPANDS_VALUES) {
    const [lo, hi] = conventionalExpandEqual(v);
    const expected = conventionalTicks(lo, hi);
    const yTicks = ticks(chartCommands(spec("scatter", [[1, v], [2, v]]), W, H), "y")
      .map((t) => t.value);
    assert.deepEqual(yTicks, expected, `y ticks for same-value v=${v}`);
    const xTicks = ticks(chartCommands(spec("scatter", [[v, 1], [v, 2]]), W, H), "x")
      .map((t) => t.value);
    assert.deepEqual(xTicks, expected, `x ticks for same-value v=${v}`);
    // カテゴリ line の y 軸も同じ範囲を使う。
    const catYTicks = ticks(chartCommands(spec("line", [["A", v], ["B", v]]), W, H), "y")
      .map((t) => t.value);
    assert.deepEqual(catYTicks, expected, `cat line y ticks for v=${v}`);
  }
});

test("fix191 RG-1673: ordinary non-degenerate ranges stay bit-identical", () => {
  // 同値でない通常値域: expandRange は [min-pad, max+pad]（pad=5%）。
  const cases = [
    ["line", [[0, 0], [10, 20]]],
    ["scatter", [[-3, 100], [7, 250]]],
    ["line", [[5, 5], [5, 9]]], // x は同値 5（従来式 [4,6]）
  ];
  for (const [type, points] of cases) {
    const cmds = chartCommands(spec(type, points), W, H);
    assertAllFinite(`${type} ${JSON.stringify(points)}`, cmds);
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const conv = (vals) => {
      const mn = Math.min(...vals), mx = Math.max(...vals);
      if (mn === mx) return conventionalTicks(mn - 1, mx + 1);
      const pad = (mx - mn) * 0.05;
      return conventionalTicks(mn - pad, mx + pad);
    };
    assert.deepEqual(ticks(cmds, "x").map((t) => t.value), conv(xs));
    assert.deepEqual(ticks(cmds, "y").map((t) => t.value), conv(ys));
  }
});
