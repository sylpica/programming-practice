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
});

test("layout: defaults reproduce the current arrangement", () => {
  const d = defaultLayoutSettings();
  assert.deepEqual(d.slots, { side: ["used"], bottom: ["trace", "final"] });
  assert.equal(d.sideWidthPct, null);
  assert.equal(d.bottomHeightPx, null);
});

test("layout: defaults are fresh objects on every call", () => {
  const a = defaultLayoutSettings();
  a.slots.side.push("trace");
  a.sideWidthPct = 30;
  const b = defaultLayoutSettings();
  assert.deepEqual(b.slots.side, ["used"]);
  assert.equal(b.sideWidthPct, null);
});

test("layout: normalize falls back to defaults for non-objects", () => {
  for (const bad of [null, undefined, "x", 42, true, [], ["trace"]])
    assert.deepEqual(normalizeLayoutSettings(bad), defaultLayoutSettings());
});

test("layout: normalize keeps a full custom arrangement exactly", () => {
  const custom = {
    slots: { side: ["final", "trace", "used"], bottom: [] },
    sideWidthPct: 33,
    bottomHeightPx: 500,
  };
  assert.deepEqual(normalizeLayoutSettings(custom), custom);
  const allBottom = {
    slots: { side: [], bottom: ["used", "final", "trace"] },
    sideWidthPct: null,
    bottomHeightPx: null,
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
  const ok = normalizeLayoutSettings({ sideWidthPct: 30.4, bottomHeightPx: 419.6 });
  assert.equal(ok.sideWidthPct, 30);
  assert.equal(ok.bottomHeightPx, 420);
  for (const [v, field] of [
    [15, "sideWidthPct"],
    [50, "sideWidthPct"],
    [240, "bottomHeightPx"],
    [900, "bottomHeightPx"],
  ])
    assert.equal(normalizeLayoutSettings({ [field]: v })[field], v);
});

test("layout: out-of-range or non-number sizes fall back to standard (null)", () => {
  for (const v of [14, 51, 0, -20])
    assert.equal(normalizeLayoutSettings({ sideWidthPct: v }).sideWidthPct, null);
  for (const v of [239, 901, 0, -1])
    assert.equal(
      normalizeLayoutSettings({ bottomHeightPx: v }).bottomHeightPx,
      null,
    );
  for (const v of ["30", NaN, Infinity, true, {}, []])
    assert.equal(normalizeLayoutSettings({ sideWidthPct: v }).sideWidthPct, null);
});

test("layout: presets are normalized and distinct", () => {
  for (const preset of Object.values(LAYOUT_PRESETS))
    assert.deepEqual(normalizeLayoutSettings(preset), preset);
  assert.deepEqual(LAYOUT_PRESETS.standard, defaultLayoutSettings());
  assert.equal(LAYOUT_PRESETS.editor.sideWidthPct, 20);
  assert.equal(LAYOUT_PRESETS.editor.bottomHeightPx, 280);
  assert.deepEqual(LAYOUT_PRESETS.trace.slots.bottom, ["trace"]);
  assert.deepEqual(LAYOUT_PRESETS.trace.slots.side, ["used", "final"]);
  assert.equal(LAYOUT_PRESETS.trace.bottomHeightPx, 560);
});

test("layout: set/get round-trips through storage", () => {
  const store = fakeStorage();
  const custom = {
    slots: { side: ["final"], bottom: ["used", "trace"] },
    sideWidthPct: 45,
    bottomHeightPx: 300,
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
    bottomHeightPx: 700,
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
    "layoutBottomHeight",
    "layoutBottomHeightValue",
    "layoutBottomHeightAuto",
    "layoutReset",
  ])
    assert.ok(html.includes(`id="${id}"`), id);
});

test("layout: app.js wires the layout module without touching other keys", () => {
  assert.ok(appSource.includes('from "./core/layout.js"'));
  assert.ok(appSource.includes("getLayoutSettings()"));
  assert.ok(appSource.includes("applyLayout(layoutSettings)"));
});

test("layout: css carries the size variables and slot rules", () => {
  assert.ok(css.includes("var(--side-w, 348px)"));
  assert.ok(css.includes("var(--side-w, 300px)"));
  assert.ok(css.includes("min(var(--bottom-h), 62%)"));
  assert.ok(css.includes(".workspace.has-bottom-size .left-column"));
  assert.ok(css.includes(".left-column.no-bottom"));
  assert.ok(css.includes(".right-column.no-side"));
  assert.ok(css.includes(".right-column.side-tall"));
});
