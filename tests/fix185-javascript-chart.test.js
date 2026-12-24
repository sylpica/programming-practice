// 修正バッチ185・JavaScriptレーンのテスト。対象：グラフ描画 API
// （lineChart／scatterChart／barChart）の chart spec（共通契約
// docs/audit/MUSE-FIX-185.md §1.2）をデータ構造レベルで検証する。
// 期待値：source は "javascript"、1回の呼び出し＝1 chart＝1系列、
// 未確定値を含む系列では chart を作らず出力へ注記を出す。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

const dJS = getDefinition("javascript");
const runJS = (code) => dJS.simulate(code, structuredClone(dJS.model.defaults));
const firstErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const chartsOf = (r) => r.paths?.[0]?.charts;
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);

test("fix185-js: lineChart が line の chart spec をパスへ追加する", async () => {
  const r = await runJS(
    'lineChart([1, 2, 3], [3, 5, 4], {title: "記録", xlabel: "日", ylabel: "点", label: "点数"});',
  );
  assert.equal(firstErr(r), null);
  assert.deepEqual(chartsOf(r), [
    {
      source: "javascript",
      type: "line",
      title: "記録",
      xlabel: "日",
      ylabel: "点",
      series: [{ label: "点数", points: [[1, 3], [2, 5], [3, 4]] }],
      note: "このアプリ内のモデル描画です。実ブラウザのJavaScriptにlineChart等の関数はありません。",
    },
  ]);
});

test("fix185-js: オプション省略時は title 等が null、label が null", async () => {
  const r = await runJS("scatterChart([1, 2], [2, 1]);");
  assert.equal(firstErr(r), null);
  assert.deepEqual(chartsOf(r), [
    {
      source: "javascript",
      type: "scatter",
      title: null,
      xlabel: null,
      ylabel: null,
      series: [{ label: null, points: [[1, 2], [2, 1]] }],
      note: "このアプリ内のモデル描画です。実ブラウザのJavaScriptにlineChart等の関数はありません。",
    },
  ]);
});

test("fix185-js: barChart はカテゴリ文字列を x に持つ bar spec を作る", async () => {
  const r = await runJS('barChart(["A", "B"], [3, 5], {label: "件数"});');
  assert.equal(firstErr(r), null);
  assert.equal(chartsOf(r).length, 1);
  assert.equal(chartsOf(r)[0].type, "bar");
  assert.deepEqual(chartsOf(r)[0].series, [
    { label: "件数", points: [["A", 3], ["B", 5]] },
  ]);
});

test("fix185-js: 複数回の呼び出しで複数の chart が呼び出し順に積まれる", async () => {
  const r = await runJS(
    "lineChart([1, 2], [1, 2]); barChart(['A'], [7]); scatterChart([0], [9]);",
  );
  assert.equal(firstErr(r), null);
  assert.deepEqual(
    chartsOf(r).map((c) => c.type),
    ["line", "bar", "scatter"],
  );
});

test("fix185-js: グラフを使わないパスでも charts は空配列で存在する", async () => {
  const r = await runJS("console.log(1);");
  assert.equal(firstErr(r), null);
  assert.deepEqual(chartsOf(r), []);
});

test("fix185-js: 未確定値を含む系列では chart を作らず注記を出す", async () => {
  const r = await runJS(
    'const x = prompt("x"); lineChart([1, 2], [x, 4]); console.log("後続");',
  );
  assert.equal(firstErr(r), null);
  assert.deepEqual(chartsOf(r), []);
  assert.ok(
    outOf(r).some((t) => t.includes("データが未確定のためグラフを描画できませんでした")),
    JSON.stringify(outOf(r)),
  );
  assert.ok(outOf(r).includes("後続"));
});

test("fix185-js: 未確定のオプション（title）でも chart を作らない", async () => {
  const r = await runJS('const t = prompt("t"); lineChart([1], [2], {title: t});');
  assert.equal(firstErr(r), null);
  assert.deepEqual(chartsOf(r), []);
  assert.ok(
    outOf(r).some((t) => t.includes("データが未確定のためグラフを描画できませんでした")),
  );
});

test("fix185-js: 長さ不一致は RangeError で名指し停止する", async () => {
  const r = await runJS("lineChart([1, 2, 3], [1, 2]);");
  const e = firstErr(r);
  assert.ok(e);
  assert.equal(e.category, "RangeError");
  assert.match(e.message, /長さが一致しません/);
  assert.deepEqual(chartsOf(r) ?? [], []);
});

test("fix185-js: 非数値・非有限・空データは誠実にエラーにする", async () => {
  for (const [code, category] of [
    ['lineChart([1, "a"], [1, 2]);', "TypeError"],
    ["lineChart([1], [Infinity]);", "TypeError"],
    ["lineChart([1], [NaN]);", "TypeError"],
    ["lineChart([], []);", "RangeError"],
    ["lineChart(1, [1]);", "TypeError"],
    ['barChart([1], [2]);', "TypeError"],
    ['barChart(["A"], ["x"]);', "TypeError"],
  ]) {
    const r = await runJS(code);
    const e = firstErr(r);
    assert.ok(e, code);
    assert.equal(e.category, category, code + " -> " + e.message);
  }
});

test("fix185-js: 分岐パスごとに charts が独立する", async () => {
  const r = await runJS(
    'const a = prompt("a"); if (a === "y") { lineChart([1], [1]); } else { barChart(["B"], [2]); }',
  );
  assert.equal(firstErr(r), null);
  assert.ok((r.paths || []).length >= 2);
  const types = (r.paths || []).map((p) => (p.charts || []).map((c) => c.type));
  assert.ok(types.some((t) => t.length === 1 && t[0] === "line"), JSON.stringify(types));
  assert.ok(types.some((t) => t.length === 1 && t[0] === "bar"), JSON.stringify(types));
});

test("fix185-js: typeof は function、同名ローカル束縛が優先する", async () => {
  const r = await runJS("console.log(typeof lineChart);");
  assert.equal(firstErr(r), null);
  assert.deepEqual(outOf(r), ["function"]);
  const r2 = await runJS("let lineChart = 5; lineChart([1], [1]);");
  const e = firstErr(r2);
  assert.ok(e);
  assert.equal(e.category, "TypeError");
});

test("fix185-js: テンプレート js-chart-line が動き chart を作る", async () => {
  const t = dJS.templates.find((x) => x.id === "js-chart-line");
  assert.ok(t, "template js-chart-line が存在する");
  const r = await dJS.simulate(t.code, structuredClone(t.model || dJS.model.defaults));
  assert.equal(firstErr(r), null);
  assert.equal(chartsOf(r).length, 1);
  assert.equal(chartsOf(r)[0].type, "line");
  assert.equal(chartsOf(r)[0].title, "学習の記録");
});

test("fix185-js: リファレンスに3関数が登録され例が動く", async () => {
  for (const name of ["lineChart", "scatterChart", "barChart"]) {
    const item = dJS.reference.find((x) => x.name === name);
    assert.ok(item, name);
    assert.equal(item.supported, true, name);
    const r = await runJS(item.example);
    assert.equal(firstErr(r), null, name + ": " + item.example);
    assert.equal(chartsOf(r).length, 1, name);
  }
});
