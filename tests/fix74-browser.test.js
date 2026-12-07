import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { TEMPLATES } from "../js/types/python/templates.js";
import { referenceAdvanced } from "../js/types/python/reference-advanced-abc.js";
import { sourceTemplates } from "../js/types/imagej/templates-data.js";

// 修正バッチ74 fix74-browser レーンの回帰テスト
// （BROWSER-R31-01：tpl-csv explain のモード条件文が単一モード UI の
// 実挙動と逆転していた件の是正）。
// 実測根拠（本レーンで再実測、証跡 BROWSER.md §1 と一致）：
// 現行 UI は単一モード（簡易モードはバッチ52で廃止、モード切替なし）で、
// 同じ画面で `import csv`＋`csv.reader(['a,b','c,d'])` が
// エラーなく [['a', 'b'], ['c', 'd']] を返す。

const py = getDefinition("python");

async function pyMerged() {
  return mergeCatalog(py, await loadAdvanced(py));
}
async function pyRun(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths && r.paths[0];
  if (!p) return { out: "", error: r.error ? String(r.error.message || r.error) : "" };
  return { out: (p.outputs || []).map((o) => o.text).join("\n"), error: p.error ? p.error.message : "" };
}

test("BROWSER-R31-01: tpl-csv の explain からモード条件文が除かれ、csv が使える実態と一致する", () => {
  const tpl = TEMPLATES.find((t) => t.id === "tpl-csv");
  assert.ok(tpl, "tpl-csv が存在する");
  // 是正後の文面（モードへの言及なし、csv で解析できることをそのまま述べる）
  assert.ok(tpl.explain.includes("csv モジュールで解析する形もできますが、ここでは読み込み済みの表をそのまま集計します。"), tpl.explain);
  // 逆転していた旧文面の断片が残っていない
  assert.ok(!tpl.explain.includes("高度モードでのみ"), tpl.explain);
  assert.ok(!tpl.explain.includes("基礎モード"), tpl.explain);
  assert.ok(!tpl.explain.includes("簡易モード"), tpl.explain);
  assert.ok(!tpl.explain.includes("import csv は未対応"), tpl.explain);
  // 課題本体・コード・期待出力は不変
  assert.ok(tpl.code.startsWith('rows = [{"month": "1", "sales": "120"}'), tpl.code);
  assert.equal(tpl.expected, "売上合計: 360");
});

test("BROWSER-R31-01: 合成カタログ側（画面表示の intro）でも是正文面になる", async () => {
  const merged = await pyMerged();
  const tpl = merged.templates.find((t) => t.id === "tpl-csv");
  assert.ok(tpl, "合成側にも tpl-csv がある");
  const shown = tpl.intro || tpl.explain;
  assert.ok(shown.includes("csv モジュールで解析する形もできます"), shown);
  assert.ok(!shown.includes("高度モードでのみ"), shown);
  assert.ok(!shown.includes("import csv は未対応"), shown);
});

test("BROWSER-R31-01: 実挙動の固定 — 単一モードで import csv ＋ csv.reader／writer が動作する", async () => {
  await pyMerged(); // アプリの通常経路（高度差分の合成）まで読み込む
  let r = await pyRun("import csv\nprint(list(csv.reader(['a,b', 'c,d'])))");
  assert.equal(r.out, "[['a', 'b'], ['c', 'd']]", r.error);
  assert.equal(r.error, "");
  r = await pyRun("import io, csv\nbuf = io.StringIO()\nw = csv.writer(buf)\nw.writerow(['a', 'b'])\nbuf.seek(0)\nprint(list(csv.reader(buf)))");
  assert.equal(r.out, "[['a', 'b']]", r.error);
  // テンプレート本体も従来どおり成立する
  const tpl = TEMPLATES.find((t) => t.id === "tpl-csv");
  r = await pyRun(tpl.code);
  assert.equal(r.out, "売上合計: 360", r.error);
});

test("BROWSER-R31-01: Python テンプレート説明文に同型のモード逆転（基礎／簡易モードでは未対応）が残っていない", () => {
  for (const t of TEMPLATES) {
    assert.ok(!t.explain.includes("基礎モード"), `${t.id}: ${t.explain}`);
    assert.ok(!t.explain.includes("簡易モード"), `${t.id}: ${t.explain}`);
    assert.ok(!t.explain.includes("高度モードでのみ"), `${t.id}: ${t.explain}`);
  }
});

test("BROWSER-R31-01: バッチ73の他文面（G09-R30-01／PYREF-A-R30-01）にモード言及の逆転がない", () => {
  // G09-R30-01: ImageJ ROI 雛形 prep（コード作成経路の一文にモード条件なし）
  const ij = sourceTemplates.find((t) => t.name === "雛形：ROI Manager の全ROIを測定");
  assert.ok(ij, "ImageJ 対象テンプレートが存在する");
  assert.ok(ij.prep.includes('makeRectangle(x, y, width, height) で ROI を作って roiManager("add") で登録する'), ij.prep);
  assert.ok(!ij.prep.includes("モード"), ij.prep);
  // PYREF-A-R30-01: abc.ABCMeta.register 文面（対象範囲の記述にモード条件なし）
  const reg = referenceAdvanced.find((r) => r.name === "abc.ABCMeta.register");
  assert.ok(reg, "abc.ABCMeta.register 項目が存在する");
  assert.ok(reg.description.includes("ユーザー定義クラス"), reg.description);
  assert.ok(reg.description.includes("組み込み型"), reg.description);
  assert.ok(!reg.description.includes("モード"), reg.description);
  assert.ok(!reg.description.includes("のみ再現"), reg.description);
});
