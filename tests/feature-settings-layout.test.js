// 設定ビュー（レイアウト）の永続化モジュール js/core/layout.js と、
// index.html／js/app.js／style.css の組み込みを検証する。
// レイアウト適用そのもの（DOM の並べ替え）は実ブラウザ確認の対象で、
// ここでは純粋な正規化・保存・復元と構造の固定を扱う。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  LAYOUT_STORAGE_KEY,
  LAYOUT_PANELS,
  PANEL_HEIGHT_KEYS,
  PANEL_HEIGHT_RANGES,
  LAYOUT_PRESETS,
  defaultLayoutSettings,
  normalizeLayoutSettings,
  getLayoutSettings,
  setLayoutSettings,
} from "../js/core/layout.js";

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    map,
  };
}

test("layout: storage key is the dedicated layout key", () => {
  assert.equal(LAYOUT_STORAGE_KEY, "programming-practice-layout-v1");
  assert.notEqual(LAYOUT_STORAGE_KEY, "programming-practice-v3");
  assert.notEqual(LAYOUT_STORAGE_KEY, "programming-practice-mode-v1");
  assert.deepEqual(LAYOUT_PANELS, ["trace", "used", "final"]);
  // エディタは高さだけを持ち、スロット移動対象には入れない。
  assert.deepEqual(PANEL_HEIGHT_KEYS, ["editor", "trace", "final", "chart", "image"]);
  assert.ok(!LAYOUT_PANELS.includes("editor"));
  assert.deepEqual(PANEL_HEIGHT_RANGES, {
    editor: { min: 200, max: 2000 },
    trace: { min: 200, max: 2000 },
    final: { min: 160, max: 2000 },
    chart: { min: 160, max: 2000 },
    image: { min: 160, max: 2000 },
  });
});

test("layout: defaults reproduce the current arrangement", () => {
  const d = defaultLayoutSettings();
  assert.deepEqual(d.slots, { side: ["used"], bottom: ["trace", "final"] });
  assert.equal(d.sideWidthPct, null);
  assert.deepEqual(d.panelHeightsPx, { editor: null, trace: null, final: null, chart: null, image: null });
  assert.ok(!("bottomHeightPx" in d));
});

test("layout: defaults are fresh objects on every call", () => {
  const a = defaultLayoutSettings();
  a.slots.side.push("trace");
  a.sideWidthPct = 30;
  a.panelHeightsPx.trace = 500;
  const b = defaultLayoutSettings();
  assert.deepEqual(b.slots.side, ["used"]);
  assert.equal(b.sideWidthPct, null);
  assert.equal(b.panelHeightsPx.trace, null);
});

test("layout: normalize falls back to defaults for non-objects", () => {
  for (const bad of [null, undefined, "x", 42, true, [], ["trace"]])
    assert.deepEqual(normalizeLayoutSettings(bad), defaultLayoutSettings());
});

test("layout: normalize keeps a full custom arrangement exactly", () => {
  const custom = {
    slots: { side: ["final", "trace", "used"], bottom: [] },
    sideWidthPct: 33,
    panelHeightsPx: { editor: 400, trace: 500, final: 300, chart: null, image: null },
  };
  assert.deepEqual(normalizeLayoutSettings(custom), custom);
  const allBottom = {
    slots: { side: [], bottom: ["used", "final", "trace"] },
    sideWidthPct: null,
    panelHeightsPx: { editor: null, trace: null, final: null, chart: null, image: null },
  };
  assert.deepEqual(normalizeLayoutSettings(allBottom), allBottom);
});

test("layout: normalize drops unknown and duplicated panel ids", () => {
  const out = normalizeLayoutSettings({
    slots: { side: ["used", "used", "nope", 42], bottom: ["trace"] },
  });
  assert.deepEqual(out.slots.side, ["used"]);
  // final は欠けているので標準スロット（下）の末尾へ戻る。
  assert.deepEqual(out.slots.bottom, ["trace", "final"]);
});

test("layout: a panel listed in both slots stays in the first one", () => {
  const out = normalizeLayoutSettings({
    slots: { side: ["trace"], bottom: ["trace", "final"] },
  });
  assert.deepEqual(out.slots.side, ["trace", "used"]);
  assert.deepEqual(out.slots.bottom, ["final"]);
});

test("layout: missing panels return to their default slots", () => {
  const out = normalizeLayoutSettings({ slots: { side: [], bottom: [] } });
  assert.deepEqual(out.slots, { side: ["used"], bottom: ["trace", "final"] });
  const partial = normalizeLayoutSettings({ slots: { bottom: ["used"] } });
  assert.deepEqual(partial.slots.bottom, ["used", "trace", "final"]);
  assert.deepEqual(partial.slots.side, []);
});

test("layout: sizes are rounded and kept inside their ranges", () => {
  const ok = normalizeLayoutSettings({
    sideWidthPct: 30.4,
    panelHeightsPx: { editor: 419.6, trace: 250.4, final: 200.5, chart: null, image: null },
  });
  assert.equal(ok.sideWidthPct, 30);
  assert.equal(ok.panelHeightsPx.editor, 420);
  assert.equal(ok.panelHeightsPx.trace, 250);
  assert.equal(ok.panelHeightsPx.final, 201);
  for (const v of [15, 50])
    assert.equal(normalizeLayoutSettings({ sideWidthPct: v }).sideWidthPct, v);
  // 上限解放後の境界: 2000 は保持され、2001 は標準へ落ちる。
  for (const [key, min, max] of [
    ["editor", 200, 2000],
    ["trace", 200, 2000],
    ["final", 160, 2000],
    ["chart", 160, 2000],
  ]) {
    const at = (v) =>
      normalizeLayoutSettings({ panelHeightsPx: { [key]: v } }).panelHeightsPx[
        key
      ];
    assert.equal(at(min), min, `${key} min`);
    assert.equal(at(max), max, `${key} max`);
    assert.equal(at(min - 1), null, `${key} min-1`);
    assert.equal(at(max + 1), null, `${key} max+1`);
  }
});

test("layout: out-of-range or non-number sizes fall back to standard (null)", () => {
  for (const v of [14, 51, 0, -20])
    assert.equal(normalizeLayoutSettings({ sideWidthPct: v }).sideWidthPct, null);
  for (const v of ["30", NaN, Infinity, true, {}, []])
    assert.equal(normalizeLayoutSettings({ sideWidthPct: v }).sideWidthPct, null);
  // キーごとに独立に落ち、他のキーは保持される。
  const mixed = normalizeLayoutSettings({
    panelHeightsPx: { editor: "wide", trace: 2001, final: 300, chart: null, image: null },
  });
  assert.deepEqual(mixed.panelHeightsPx, {
    editor: null,
    trace: null,
    final: 300,
    chart: null,
    image: null,
  });
  const lowFinal = normalizeLayoutSettings({
    panelHeightsPx: { editor: 200, trace: 200, final: 100, chart: null, image: null },
  });
  assert.deepEqual(lowFinal.panelHeightsPx, {
    editor: 200,
    trace: 200,
    final: null,
    chart: null,
    image: null,
  });
});

test("layout: non-object panelHeightsPx falls back to all standard", () => {
  for (const bad of [42, "x", [300, 300, 300], true])
    assert.deepEqual(
      normalizeLayoutSettings({ panelHeightsPx: bad }).panelHeightsPx,
      { editor: null, trace: null, final: null, chart: null, image: null },
    );
  // 未知のキーは捨てられる（used は個別高さを持たない）。
  const out = normalizeLayoutSettings({
    panelHeightsPx: { used: 500, trace: 300 },
  });
  assert.deepEqual(out.panelHeightsPx, { editor: null, trace: 300, final: null, chart: null, image: null });
  assert.ok(!("used" in out.panelHeightsPx));
});

test("layout: legacy bottomHeightPx migrates by the 1 : 0.65 split", () => {
  const m500 = normalizeLayoutSettings({ bottomHeightPx: 500 });
  assert.deepEqual(m500.panelHeightsPx, { editor: null, trace: 296, final: 192, chart: null, image: null });
  assert.ok(!("bottomHeightPx" in m500));
  const m900 = normalizeLayoutSettings({ bottomHeightPx: 900 });
  assert.deepEqual(m900.panelHeightsPx, { editor: null, trace: 538, final: 350, chart: null, image: null });
  // 小さい旧値は按分結果が下限未満のため両方とも標準へ畳まれる。
  const m280 = normalizeLayoutSettings({ bottomHeightPx: 280 });
  assert.deepEqual(m280.panelHeightsPx, { editor: null, trace: null, final: null, chart: null, image: null });
  // 旧範囲外・型不正の bottomHeightPx は移行元にならない。
  for (const bad of [239, 901, "500", NaN, null])
    assert.deepEqual(
      normalizeLayoutSettings({ bottomHeightPx: bad }).panelHeightsPx,
      { editor: null, trace: null, final: null, chart: null, image: null },
      String(bad),
    );
  // 移行は冪等（移行後の形を再度正規化しても変わらない）。
  assert.deepEqual(normalizeLayoutSettings(m500), m500);
});

test("layout: new panel heights win over legacy migration per key", () => {
  const mixed = normalizeLayoutSettings({
    panelHeightsPx: { trace: 700 },
    bottomHeightPx: 500,
  });
  assert.deepEqual(mixed.panelHeightsPx, { editor: null, trace: 700, final: 192, chart: null, image: null });
  // 無効な新値のキーは旧値の按分へフォールバックする。
  const invalidNew = normalizeLayoutSettings({
    panelHeightsPx: { trace: "wide" },
    bottomHeightPx: 500,
  });
  assert.deepEqual(invalidNew.panelHeightsPx, {
    editor: null,
    trace: 296,
    final: 192,
    chart: null,
    image: null,
  });
});

test("layout: legacy save migrates on read and rewrites in the new shape", () => {
  const store = fakeStorage({
    [LAYOUT_STORAGE_KEY]: JSON.stringify({
      slots: { side: ["used"], bottom: ["trace", "final"] },
      sideWidthPct: 30,
      bottomHeightPx: 500,
    }),
  });
  const read = getLayoutSettings(store);
  assert.deepEqual(read.panelHeightsPx, { editor: null, trace: 296, final: 192, chart: null, image: null });
  assert.equal(read.sideWidthPct, 30);
  const saved = setLayoutSettings(read, store);
  const raw = JSON.parse(store.map.get(LAYOUT_STORAGE_KEY));
  assert.deepEqual(raw, saved);
  assert.ok(!("bottomHeightPx" in raw));
  assert.deepEqual(getLayoutSettings(store), read);
});

test("layout: presets are normalized and distinct", () => {
  for (const preset of Object.values(LAYOUT_PRESETS))
    assert.deepEqual(normalizeLayoutSettings(preset), preset);
  assert.deepEqual(LAYOUT_PRESETS.standard, defaultLayoutSettings());
  assert.equal(LAYOUT_PRESETS.editor.sideWidthPct, 20);
  assert.deepEqual(LAYOUT_PRESETS.editor.panelHeightsPx, {
    editor: 560,
    trace: 200,
    final: 160,
    chart: null,
    image: null,
  });
  assert.deepEqual(LAYOUT_PRESETS.trace.slots.bottom, ["trace"]);
  assert.deepEqual(LAYOUT_PRESETS.trace.slots.side, ["used", "final"]);
  assert.deepEqual(LAYOUT_PRESETS.trace.panelHeightsPx, {
    editor: null,
    trace: 640,
    final: null,
    chart: null,
    image: null,
  });
});

test("layout: set/get round-trips through storage", () => {
  const store = fakeStorage();
  const custom = {
    slots: { side: ["final"], bottom: ["used", "trace"] },
    sideWidthPct: 45,
    panelHeightsPx: { editor: 480, trace: 300, final: null, chart: null, image: null },
  };
  const saved = setLayoutSettings(custom, store);
  assert.deepEqual(saved, custom);
  assert.deepEqual(JSON.parse(store.map.get(LAYOUT_STORAGE_KEY)), custom);
  assert.deepEqual(getLayoutSettings(store), custom);
});

test("layout: set sanitizes before saving", () => {
  const store = fakeStorage();
  const saved = setLayoutSettings(
    { slots: { side: ["bogus"], bottom: [] }, sideWidthPct: 99 },
    store,
  );
  assert.deepEqual(saved, defaultLayoutSettings());
  assert.deepEqual(JSON.parse(store.map.get(LAYOUT_STORAGE_KEY)), saved);
});

test("layout: corrupted or shape-broken saves fall back safely", () => {
  const broken = fakeStorage({ [LAYOUT_STORAGE_KEY]: "{not json" });
  assert.deepEqual(getLayoutSettings(broken), defaultLayoutSettings());
  const wrongShape = fakeStorage({
    [LAYOUT_STORAGE_KEY]: JSON.stringify({ slots: 42, sideWidthPct: "wide" }),
  });
  assert.deepEqual(getLayoutSettings(wrongShape), defaultLayoutSettings());
  const empty = fakeStorage();
  assert.deepEqual(getLayoutSettings(empty), defaultLayoutSettings());
});

test("layout: throwing storage never propagates", () => {
  const throwing = {
    getItem() {
      throw Error("blocked");
    },
    setItem() {
      throw Error("blocked");
    },
  };
  assert.deepEqual(getLayoutSettings(throwing), defaultLayoutSettings());
  const custom = { ...defaultLayoutSettings(), sideWidthPct: 22 };
  assert.deepEqual(setLayoutSettings(custom, throwing), custom);
});

test("layout: memory fallback works when storage is unavailable", () => {
  const custom = {
    slots: { side: [], bottom: ["final", "used", "trace"] },
    sideWidthPct: null,
    panelHeightsPx: { editor: null, trace: 700, final: 500, chart: null, image: null },
  };
  setLayoutSettings(custom, null);
  assert.deepEqual(getLayoutSettings(null), custom);
});

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appSource = fs.readFileSync(
  new URL("../js/app.js", import.meta.url),
  "utf8",
);
const css = fs.readFileSync(new URL("../style.css", import.meta.url), "utf8");

test("layout: settings is the fifth view next to the existing four", () => {
  for (const view of ["practice", "reference", "templates", "glossary", "settings"])
    assert.ok(html.includes(`data-view="${view}"`), `nav button ${view}`);
  assert.ok(html.includes('<section id="settings" class="view" hidden>'));
});

test("layout: panels live in slot containers in the standard arrangement", () => {
  const bottomAt = html.indexOf('id="bottomSlot"');
  const traceAt = html.indexOf('id="panelTrace"');
  const finalAt = html.indexOf('id="panelFinal"');
  const sideAt = html.indexOf('id="sideSlot"');
  const usedAt = html.indexOf('id="panelUsed"');
  for (const at of [bottomAt, traceAt, finalAt, sideAt, usedAt])
    assert.ok(at >= 0);
  assert.ok(bottomAt < traceAt && traceAt < finalAt);
  assert.ok(sideAt < usedAt);
  // バッチ185: グラフパネルは下スロット内、final の後ろに固定（移動対象外）。
  const chartAt = html.indexOf('id="panelChart"');
  assert.ok(chartAt > finalAt && chartAt < sideAt);
});

test("layout: settings controls exist for presets, slots and sizes", () => {
  for (const preset of ["standard", "editor", "trace"])
    assert.ok(html.includes(`data-layout-preset="${preset}"`), preset);
  for (const id of [
    "sideSlotList",
    "bottomSlotList",
    "layoutSideWidth",
    "layoutSideWidthValue",
    "layoutSideWidthAuto",
    "layoutEditorHeight",
    "layoutEditorHeightValue",
    "layoutEditorHeightAuto",
    "layoutTraceHeight",
    "layoutTraceHeightValue",
    "layoutTraceHeightAuto",
    "layoutFinalHeight",
    "layoutFinalHeightValue",
    "layoutFinalHeightAuto",
    "layoutChartHeight",
    "layoutChartHeightValue",
    "layoutChartHeightAuto",
    "layoutReset",
  ])
    assert.ok(html.includes(`id="${id}"`), id);
  // 共有のボトム高さスライダーは廃止されている。
  assert.ok(!html.includes('id="layoutBottomHeight"'));
  // 各高さスライダーの範囲（上限解放）と刻み。
  for (const [id, min, max] of [
    ["layoutEditorHeight", "200", "2000"],
    ["layoutTraceHeight", "200", "2000"],
    ["layoutFinalHeight", "160", "2000"],
    ["layoutChartHeight", "160", "2000"],
  ]) {
    const at = html.indexOf(`id="${id}"`);
    const tag = html.slice(at, html.indexOf("/>", at));
    assert.ok(tag.includes(`min="${min}"`), `${id} min`);
    assert.ok(tag.includes(`max="${max}"`), `${id} max`);
    assert.ok(tag.includes('step="10"'), `${id} step`);
  }
});

test("layout: app.js wires the layout module without touching other keys", () => {
  assert.ok(appSource.includes('from "./core/layout.js"'));
  assert.ok(appSource.includes("getLayoutSettings()"));
  assert.ok(appSource.includes("applyLayout(layoutSettings)"));
});

test("layout: css carries the size variables and slot rules", () => {
  assert.ok(css.includes("var(--side-w, 348px)"));
  assert.ok(css.includes("var(--side-w, 300px)"));
  assert.ok(css.includes(".left-column.no-bottom"));
  assert.ok(css.includes(".right-column.no-side"));
  assert.ok(css.includes(".right-column.side-tall"));
  // 個別高さ: 変数とモードクラスがあり、62% キャップは残っていない。
  assert.ok(css.includes("var(--editor-h)"));
  assert.ok(css.includes("var(--trace-h)"));
  assert.ok(css.includes("var(--final-h)"));
  assert.ok(css.includes("var(--chart-h)"));
  assert.ok(css.includes("var(--bottom-total"));
  assert.ok(css.includes(".workspace.has-panel-heights"));
  assert.ok(css.includes(".workspace.has-editor-size"));
  assert.ok(!css.includes("62%"));
  assert.ok(!css.includes("--bottom-h"));
});
