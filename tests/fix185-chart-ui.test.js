// バッチ185（グラフ機能）UIレーン: chartCommands の命令列検証と
// layout の chart キー正規化、index.html／app.js／style.css の組み込み固定。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chartCommands, CHART_COLORS } from "../js/core/chart-render.js";
import {
  PANEL_HEIGHT_KEYS,
  PANEL_HEIGHT_RANGES,
  defaultLayoutSettings,
  normalizeLayoutSettings,
} from "../js/core/layout.js";

const W = 600, H = 300;
const byOp = (cmds, op) => cmds.filter((c) => c.op === op);

test("fix185 chart: line emits segments and points within the plot area", () => {
  const spec = {
    source: "python", type: "line", title: "y=x", xlabel: "x", ylabel: "y",
    series: [{ label: "s1", points: [[0, 0], [1, 1], [2, 4]] }], note: null,
  };
  const cmds = chartCommands(spec, W, H);
  assert.equal(byOp(cmds, "segment").length, 2);
  assert.equal(byOp(cmds, "point").length, 3);
  assert.equal(byOp(cmds, "title")[0].text, "y=x");
  assert.equal(byOp(cmds, "axisLabel").length, 2);
  // 座標はキャンバス内に収まる。
  for (const c of cmds)
    for (const k of ["x", "x1", "x2"])
      if (k in c) assert.ok(c[k] >= 0 && c[k] <= W, `${c.op}.${k}`);
  for (const c of cmds)
    for (const k of ["y", "y1", "y2"])
      if (k in c) assert.ok(c[k] >= 0 && c[k] <= H, `${c.op}.${k}`);
  // 単調増加データでは点の y は下がっていく（画面座標）。
  const pts = byOp(cmds, "point");
  assert.ok(pts[0].y > pts[1].y && pts[1].y > pts[2].y);
  assert.equal(pts[0].dataX, 0);
  assert.equal(pts[2].dataY, 4);
});

test("fix185 chart: axes and ticks cover the data range", () => {
  const spec = {
    source: "javascript", type: "scatter", title: null, xlabel: null, ylabel: null,
    series: [{ label: null, points: [[10, 100], [20, 200]] }], note: null,
  };
  const cmds = chartCommands(spec, W, H);
  assert.equal(byOp(cmds, "axis").length, 2);
  const yTicks = byOp(cmds, "tick").filter((t) => t.axis === "y");
  const xTicks = byOp(cmds, "tick").filter((t) => t.axis === "x");
  assert.equal(yTicks.length, 5);
  assert.equal(xTicks.length, 5);
  assert.ok(yTicks[0].value <= 100 && yTicks.at(-1).value >= 200);
  assert.ok(xTicks[0].value <= 10 && xTicks.at(-1).value >= 20);
  assert.equal(byOp(cmds, "segment").length, 0);
  assert.equal(byOp(cmds, "point").length, 2);
  assert.equal(byOp(cmds, "title").length, 0);
});

test("fix185 chart: bar uses category ticks and zero-based bars", () => {
  const spec = {
    source: "vba", type: "bar", title: "売上", xlabel: null, ylabel: "円",
    series: [{ label: null, points: [["A", 10], ["B", 30]] }], note: "注記",
  };
  const cmds = chartCommands(spec, W, H);
  const bars = byOp(cmds, "bar");
  assert.equal(bars.length, 2);
  assert.deepEqual(bars.map((b) => b.category), ["A", "B"]);
  assert.ok(bars[1].height > bars[0].height);
  // 棒は x 軸（下端）まで届く。
  const axisX = byOp(cmds, "axis").find((a) => a.axis === "x");
  for (const b of bars)
    assert.ok(Math.abs(b.y + b.height - axisX.y1) < 1e-6);
  const xTicks = byOp(cmds, "tick").filter((t) => t.axis === "x");
  assert.deepEqual(xTicks.map((t) => t.text), ["A", "B"]);
  // 複数系列ではカテゴリ内で横に並ぶ（重ならない）。
  const two = chartCommands(
    { ...spec, series: [
      { label: "a", points: [["A", 10]] },
      { label: "b", points: [["A", 20]] },
    ] },
    W, H,
  );
  const tb = byOp(two, "bar");
  assert.equal(tb.length, 2);
  assert.ok(tb[0].x + tb[0].width <= tb[1].x + 1e-9);
});

test("fix185 chart: degenerate inputs stay finite and honest", () => {
  // 空系列: 軸と目盛りだけ（系列命令なし）。
  const empty = chartCommands(
    { source: "python", type: "line", title: null, xlabel: null, ylabel: null, series: [], note: null },
    W, H,
  );
  assert.equal(byOp(empty, "segment").length + byOp(empty, "point").length, 0);
  assert.equal(byOp(empty, "axis").length, 2);
  // 単一点: 線分なし、点1つ、座標は有限。
  const single = chartCommands(
    { source: "python", type: "line", title: null, xlabel: null, ylabel: null,
      series: [{ label: null, points: [[5, 5]] }], note: null },
    W, H,
  );
  assert.equal(byOp(single, "segment").length, 0);
  const p = byOp(single, "point")[0];
  assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  // 非有限の点は除外される。
  const withBad = chartCommands(
    { source: "python", type: "scatter", title: null, xlabel: null, ylabel: null,
      series: [{ label: null, points: [[0, 0], [1, NaN], [2, Infinity], [3, 3]] }], note: null },
    W, H,
  );
  assert.equal(byOp(withBad, "point").length, 2);
  // 未知の type は系列を描かない。
  const unknown = chartCommands(
    { source: "python", type: "pie", title: null, xlabel: null, ylabel: null,
      series: [{ label: null, points: [[0, 0], [1, 1]] }], note: null },
    W, H,
  );
  assert.equal(
    byOp(unknown, "segment").length + byOp(unknown, "point").length + byOp(unknown, "bar").length,
    0,
  );
  // 負の棒はゼロ線から下に伸びる。
  const neg = chartCommands(
    { source: "vba", type: "bar", title: null, xlabel: null, ylabel: null,
      series: [{ label: null, points: [["A", -10]] }], note: null },
    W, H,
  );
  const nb = byOp(neg, "bar")[0];
  assert.ok(nb.height > 0);
  const yZeroTick = byOp(neg, "tick").filter((t) => t.axis === "y");
  assert.ok(yZeroTick[0].value <= -10);
  assert.ok(CHART_COLORS.length >= 1);
});

test("fix185 chart: legend only for two or more labeled series", () => {
  const one = chartCommands(
    { source: "python", type: "line", title: null, xlabel: null, ylabel: null,
      series: [{ label: "only", points: [[0, 0], [1, 1]] }], note: null },
    W, H,
  );
  assert.equal(byOp(one, "legend").length, 0);
  const two = chartCommands(
    { source: "python", type: "line", title: null, xlabel: null, ylabel: null,
      series: [
        { label: "a", points: [[0, 0], [1, 1]] },
        { label: "b", points: [[0, 1], [1, 0]] },
      ], note: null },
    W, H,
  );
  assert.deepEqual(byOp(two, "legend").map((l) => l.label), ["a", "b"]);
});

test("fix185 layout: chart height key normalization and legacy compat", () => {
  assert.ok(PANEL_HEIGHT_KEYS.includes("chart"));
  assert.deepEqual(PANEL_HEIGHT_RANGES.chart, { min: 160, max: 2000 });
  // chart はスロット移動対象ではない。
  const d = defaultLayoutSettings();
  assert.equal(d.panelHeightsPx.chart, null);
  assert.deepEqual(d.slots, { side: ["used"], bottom: ["trace", "final"] });
  const at = (v) =>
    normalizeLayoutSettings({ panelHeightsPx: { chart: v } }).panelHeightsPx.chart;
  assert.equal(at(160), 160);
  assert.equal(at(2000), 2000);
  assert.equal(at(159), null);
  assert.equal(at(2001), null);
  assert.equal(at("300"), null);
  assert.equal(at(300.4), 300);
  // 旧保存値（chart キー無し）は標準（null）へフォールバックし、他キーを壊さない。
  const legacy = normalizeLayoutSettings({
    panelHeightsPx: { editor: 400, trace: 500, final: 300 },
  });
  assert.deepEqual(legacy.panelHeightsPx, {
    editor: 400, trace: 500, final: 300, chart: null, image: null,
  });
  // 旧 bottomHeightPx 移行は chart へ波及しない。
  const migrated = normalizeLayoutSettings({ bottomHeightPx: 500 });
  assert.equal(migrated.panelHeightsPx.chart, null);
  assert.equal(migrated.panelHeightsPx.trace, 296);
});

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appSource = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../style.css", import.meta.url), "utf8");

test("fix185 ui: panel, slider and wiring are in place", () => {
  const finalAt = html.indexOf('id="panelFinal"');
  const chartAt = html.indexOf('id="panelChart"');
  const sideAt = html.indexOf('id="sideSlot"');
  assert.ok(finalAt >= 0 && chartAt > finalAt && chartAt < sideAt);
  assert.ok(html.includes('<span class="number">04</span> グラフ'));
  assert.ok(html.includes('id="panelChart" hidden'));
  for (const id of ["layoutChartHeight", "layoutChartHeightValue", "layoutChartHeightAuto"])
    assert.ok(html.includes(`id="${id}"`), id);
  const at = html.indexOf('id="layoutChartHeight"');
  const tag = html.slice(at, html.indexOf("/>", at));
  assert.ok(tag.includes('min="160"') && tag.includes('max="2000"') && tag.includes('step="10"'));
  assert.ok(appSource.includes('from "./core/chart-render.js"'));
  assert.ok(appSource.includes("renderCharts(p)"));
  assert.ok(appSource.includes('"panelChart"'));
  assert.ok(appSource.includes('key: "chart"'));
  assert.ok(appSource.includes('"--chart-h"'));
  assert.ok(css.includes("var(--chart-h)"));
  assert.ok(css.includes(".chart-panel[hidden]"));
  assert.ok(css.includes(".chart-canvas"));
  // chart はスロット移動対象に含まれない。
  assert.ok(!appSource.includes('chart: () => $("panelChart")'));
});
