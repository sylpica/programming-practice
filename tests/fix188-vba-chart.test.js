import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// fix188（RG-1669／RG-1670）: XlChartType 定数の是正と、折れ線の
// カテゴリ軸・散布図の数値軸の扱いの是正を検証する。
// 一次資料: Microsoft Learn「XlChartType enumeration」
// （xlLine=4／xlXYScatter=-4169／xlColumnClustered=51／
//   xlColumnStacked100=53、バッチ188で実読）。
// 散布図はカテゴリを水平軸に表示できず（数値軸のみ）、折れ線の
// 水平軸はカテゴリ軸で文字列カテゴリを等間隔に描画する
// （Microsoft Support の散布／折れ線ドキュメント）。
const vba = getDefinition("vba");
const run = async (code, model) =>
  vba.simulate(code, model ?? structuredClone(vba.model.defaults));
const runBody = async (body, model) => run(`Sub Main()\n${body}\nEnd Sub`, model);
const NO_DATA = "グラフのデータが無いためグラフを描画できませんでした";
const SCATTER_NOTE = "X値が数値でないため散布図を描画できませんでした";
const UNKNOWN_NOTE = "データが未確定のためグラフを描画できませんでした";
const noteTexts = (r) => r.paths[0].outputs.map((o) => o.text);

test("fix188-vba: xlColumnClustered が 51 と表示される", async () => {
  const r = await runBody(`Debug.Print xlColumnClustered`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(
    r.paths[0].outputs.map((o) => o.text),
    ["51"],
  );
});

test("fix188-vba: ChartType = xlColumnClustered の読み戻しが 51", async () => {
  const r = await runBody(`
    Dim cht
    Set cht = Charts.Add
    cht.SetSourceData Range("A1:B4")
    cht.ChartType = xlColumnClustered
    Debug.Print cht.ChartType`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(
    r.paths[0].outputs.map((o) => o.text),
    ["51"],
  );
});

test("fix188-vba: 数値リテラル ChartType = 51 で bar spec が生成される", async () => {
  const r = await runBody(`
    Dim cht
    Set cht = Charts.Add
    cht.SetSourceData Range("A1:B4")
    cht.ChartType = 51`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.equal(r.paths[0].charts[0].type, "bar");
  assert.deepEqual(r.paths[0].charts[0].series[0].points, [
    ["りんご", 85],
    ["みかん", 60],
    ["ぶどう", 45],
  ]);
});

test("fix188-vba: ChartType = 53 は未対応エラーになる（反転の解消確認）", async () => {
  const r = await runBody(`
    Dim cht
    Set cht = Charts.Add
    cht.ChartType = 53`);
  const errText = JSON.stringify(r.error ?? r.paths[0].error ?? "");
  assert.ok(r.error || r.paths[0].error, "エラーになること");
  assert.match(errText, /ChartType/);
  assert.deepEqual(r.paths[0].charts, []);
});

test("fix188-vba: xlLine + SetSourceData（文字列カテゴリ）で line spec が生成される", async () => {
  const r = await runBody(`
    Dim cht
    Set cht = Charts.Add
    cht.SetSourceData Range("A1:B4")
    cht.ChartType = xlLine`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.equal(r.paths[0].charts[0].type, "line");
  assert.deepEqual(r.paths[0].charts[0].series, [
    {
      label: "点数",
      points: [
        ["りんご", 85],
        ["みかん", 60],
        ["ぶどう", 45],
      ],
    },
  ]);
  assert.ok(!noteTexts(r).includes(NO_DATA), JSON.stringify(noteTexts(r)));
});

test("fix188-vba: xlLine を SetSourceData の前に設定しても同じ結果（順序組合せ）", async () => {
  const r = await runBody(`
    Dim cht
    Set cht = Charts.Add
    cht.ChartType = xlLine
    cht.SetSourceData Range("A1:B4")`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.equal(r.paths[0].charts[0].type, "line");
  assert.deepEqual(r.paths[0].charts[0].series[0].points, [
    ["りんご", 85],
    ["みかん", 60],
    ["ぶどう", 45],
  ]);
  assert.ok(!noteTexts(r).includes(NO_DATA), JSON.stringify(noteTexts(r)));
});

test("fix188-vba: xlLine + 数値 X（NewSeries）では数値 points のまま", async () => {
  const r = await runBody(`
    Dim cht, ser
    Set cht = Charts.Add
    cht.ChartType = xlLine
    Set ser = cht.SeriesCollection.NewSeries
    ser.XValues = Array(10, 20, 30)
    ser.Values = Array(3, 1, 4)`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.equal(r.paths[0].charts[0].type, "line");
  assert.deepEqual(r.paths[0].charts[0].series[0].points, [
    [10, 3],
    [20, 1],
    [30, 4],
  ]);
});

test("fix188-vba: xlLine + 混在カテゴリでは全点が文字列化される", async () => {
  const r = await runBody(`
    Dim cht, ser
    Set cht = Charts.Add
    cht.ChartType = xlLine
    Set ser = cht.SeriesCollection.NewSeries
    ser.XValues = Array("a", 2, "c")
    ser.Values = Array(3, 1, 4)`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.deepEqual(r.paths[0].charts[0].series[0].points, [
    ["a", 3],
    ["2", 1],
    ["c", 4],
  ]);
});

test("fix188-vba: SetSourceData A1:C4（値列2列）+ xlLine で2系列ともカテゴリ points", async () => {
  const model = {
    A1: "商品",
    B1: "点数",
    C1: "個数",
    A2: "りんご",
    B2: 85,
    C2: 30,
    A3: "みかん",
    B3: 60,
    C3: 25,
    A4: "ぶどう",
    B4: 45,
    C4: 20,
  };
  const r = await runBody(
    `
    Dim cht
    Set cht = Charts.Add
    cht.SetSourceData Range("A1:C4")
    cht.ChartType = xlLine`,
    model,
  );
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.equal(r.paths[0].charts.length, 1);
  assert.equal(r.paths[0].charts[0].type, "line");
  assert.deepEqual(r.paths[0].charts[0].series, [
    {
      label: "点数",
      points: [
        ["りんご", 85],
        ["みかん", 60],
        ["ぶどう", 45],
      ],
    },
    {
      label: "個数",
      points: [
        ["りんご", 30],
        ["みかん", 25],
        ["ぶどう", 20],
      ],
    },
  ]);
});

test("fix188-vba: xlXYScatter + 文字列 X では専用注記が出て「データが無い」文言を含まない", async () => {
  const r = await runBody(`
    Dim cht
    Set cht = Charts.Add
    cht.SetSourceData Range("A1:B4")
    cht.ChartType = xlXYScatter`);
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(r.paths[0].charts, []);
  assert.ok(noteTexts(r).includes(SCATTER_NOTE), JSON.stringify(noteTexts(r)));
  assert.ok(
    !noteTexts(r).some((t) => t.includes("データが無い")),
    JSON.stringify(noteTexts(r)),
  );
});

test("fix188-vba: 未確定セル + scatter + 文字列 X では未確定の注記が優先される", async () => {
  const model = structuredClone(vba.model.defaults);
  model.B3 = { kind: "unknown", source: "モデルシート B3 の値による" };
  const r = await runBody(
    `
    Dim cht
    Set cht = Charts.Add
    cht.SetSourceData Range("A1:B4")
    cht.ChartType = xlXYScatter`,
    model,
  );
  assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
  assert.deepEqual(r.paths[0].charts, []);
  assert.ok(noteTexts(r).includes(UNKNOWN_NOTE), JSON.stringify(noteTexts(r)));
  assert.ok(!noteTexts(r).includes(SCATTER_NOTE), JSON.stringify(noteTexts(r)));
});
