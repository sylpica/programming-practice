import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { templatesAdvanced } from "../js/types/vba/templates-advanced.js";

// fix185（グラフ機能バッチ・Excel VBAレーン）: Chart 作成相当の呼び出しが
// パス結果の charts（chart spec、共通契約 MUSE-FIX-185 §1.2）へ確定する
// ことを、描画ではなくデータ構造レベルで検証する。
// 期待値の根拠: XlChartType の値は Microsoft Learn「XlChartType enumeration」
// （xlLine=4／xlXYScatter=-4169／xlColumnClustered=51、確認日 2026-12-24。
// fix188 で一次資料を実読して是正：53 は xlColumnStacked100）。
// 系列データはモデルシートのセル値そのもの（捏造なし）。
const vba = getDefinition("vba");
const run = async (code, model) =>
  vba.simulate(code, model ?? structuredClone(vba.model.defaults));
const runBody = async (body, model) => run(`Sub Main()\n${body}\nEnd Sub`, model);
const NOTE =
  "実 Excel ではグラフシート／埋め込みグラフとして表示されますが、本アプリではモデルシートのデータからグラフパネルに描画します";

test("fix185-vba: Charts.Add + SetSourceData で棒グラフ spec がセル値と一致する", async () => {
  const r = await runBody(`
    Dim cht
    Set cht = Charts.Add
    cht.SetSourceData Range("A1:B4")
    cht.ChartType = xlColumnClustered
    cht.HasTitle = True
    cht.ChartTitle.Text = "商品別の点数"`);
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(r.paths[0].charts, [
    {
      source: "vba",
      type: "bar",
      title: "商品別の点数",
      xlabel: null,
      ylabel: null,
      series: [
        {
          label: "点数",
          points: [
            ["りんご", 85],
            ["みかん", 60],
            ["ぶどう", 45],
          ],
        },
      ],
      note: NOTE,
    },
  ]);
});

test("fix185-vba: ChartObjects.Add(...).Chart + NewSeries で散布図 spec ができる", async () => {
  const model = { A2: 1, A3: 2, A4: 3, B2: 10, B3: 20, B4: 30 };
  const r = await runBody(
    `
    Dim cht, ser
    Set cht = ActiveSheet.ChartObjects.Add(10, 10, 300, 200).Chart
    cht.ChartType = xlXYScatter
    Set ser = cht.SeriesCollection.NewSeries
    ser.Name = "測定値"
    ser.XValues = Range("A2:A4")
    ser.Values = Range("B2:B4")`,
    model,
  );
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(r.paths[0].charts, [
    {
      source: "vba",
      type: "scatter",
      title: null,
      xlabel: null,
      ylabel: null,
      series: [
        {
          label: "測定値",
          points: [
            [1, 10],
            [2, 20],
            [3, 30],
          ],
        },
      ],
      note: NOTE,
    },
  ]);
});

test("fix185-vba: xlLine + 配列の Values／XValues で折れ線 spec ができる", async () => {
  const r = await runBody(`
    Dim cht, ser
    Set cht = Charts.Add()
    cht.ChartType = xlLine
    Set ser = cht.SeriesCollection.NewSeries()
    ser.Values = Array(3, 1, 4)
    ser.XValues = Array(10, 20, 30)`);
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.equal(r.paths[0].charts[0].type, "line");
  assert.deepEqual(r.paths[0].charts[0].series, [
    {
      label: null,
      points: [
        [10, 3],
        [20, 1],
        [30, 4],
      ],
    },
  ]);
});

test("fix185-vba: 未確定セルが系列に含まれれば chart を作らず誠実な注記を出す", async () => {
  const model = structuredClone(vba.model.defaults);
  model.B3 = { kind: "unknown", source: "モデルシート B3 の値による" };
  const r = await runBody(
    `
    Dim cht
    Set cht = Charts.Add
    cht.SetSourceData Range("A1:B4")`,
    model,
  );
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(r.paths[0].charts, []);
  assert.ok(
    r.paths[0].outputs.some(
      (o) => o.text === "データが未確定のためグラフを描画できませんでした",
    ),
    JSON.stringify(r.paths[0].outputs),
  );
});

test("fix185-vba: XlChartType 定数が実 Excel の値で解決される", async () => {
  const r = await runBody(`
    Debug.Print xlLine
    Debug.Print xlXYScatter
    Debug.Print xlColumnClustered`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(
    r.paths[0].outputs.map((o) => o.text),
    ["4", "-4169", "51"],
  );
});

test("fix185-vba: グラフを作らないコードでは charts は空配列", async () => {
  const r = await runBody(`Debug.Print Range("B2").Value`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(r.paths[0].charts, []);
  assert.deepEqual(
    r.paths[0].outputs.map((o) => o.text),
    ["85"],
  );
});

test("fix185-vba: テンプレート vba-adv-chart がモデルシート初期値と整合する spec を出す", async () => {
  const t = templatesAdvanced.find((x) => x.id === "vba-adv-chart");
  assert.ok(t, "テンプレートが存在する");
  const r = await run(t.code);
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.equal(r.paths[0].charts[0].type, "bar");
  assert.equal(r.paths[0].charts[0].title, "商品別の点数");
  assert.deepEqual(r.paths[0].charts[0].series[0].points, [
    ["りんご", 85],
    ["みかん", 60],
    ["ぶどう", 45],
  ]);
});

test("fix185-vba: Dim ch As Object + Set ch = Charts.Add が 424 にならず spec を出す（統括統合で発見）", async () => {
  const r = await runBody(`
    Dim ch As Object
    Set ch = Charts.Add
    ch.SetSourceData Range("A1:B4")
    ch.ChartType = xlColumnClustered
    ch.HasTitle = True
    ch.ChartTitle.Text = "VBA graph"`);
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.equal(r.paths[0].charts[0].type, "bar");
  assert.equal(r.paths[0].charts[0].title, "VBA graph");
  assert.deepEqual(r.paths[0].charts[0].series[0].points, [
    ["りんご", 85],
    ["みかん", 60],
    ["ぶどう", 45],
  ]);
});
