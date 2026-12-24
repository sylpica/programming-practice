// CONV-R9-STORAGE（設定側）: レイアウト永続化の敵対的形状ファズ。
// 実モジュールを import し、新規シード 2026112211 の形状生成で
// 正規化の不変条件（パネル3種ちょうど1回ずつ・範囲クランプ・冪等性・
// 保存失敗で例外を投げない）を固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getLayoutSettings, setLayoutSettings, normalizeLayoutSettings,
  LAYOUT_STORAGE_KEY, LAYOUT_PANELS,
} from "../js/core/layout.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeStorage(init = {}, fail = false) {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { if (fail) throw Error("quota"); map.set(k, String(v)); },
  };
}

// バッチ52: モードの敵対的 raw テスト（getMode）は、簡易／高度モードの
// 廃止と js/core/mode.js の削除に伴い除去した。旧モード保存キーは
// アプリから読まれないため、敵対的形状の値が残っていても影響しない。
test("R9設定: レイアウト正規化は敵対的形状でもパネル不変条件・範囲・冪等性を守る", () => {
  const rnd = mulberry32(2026112211);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const weird = [null, 42, "x", [], {}, { slots: null }, { slots: { side: "x" } },
    { slots: { side: ["__proto__", "trace", "trace", 42, null], bottom: ["constructor"] } },
    { slots: { side: Array(5000).fill("used"), bottom: [] } },
    { sideWidthPct: 1e999 }, { sideWidthPct: -5 }, { sideWidthPct: "30" },
    { bottomHeightPx: 239 }, { bottomHeightPx: 901 }, { bottomHeightPx: 240.4 },
    JSON.parse('{"__proto__":{"side":["used"]},"slots":{"side":["final"],"bottom":[]}}')];
  for (let i = 0; i < 2000; i++) {
    const inp = rnd() < 0.5
      ? pick(weird)
      : { slots: { side: [pick(["trace", "used", "final", "__proto__", 42, null])], bottom: [pick(["trace", "used", "final"])] },
          sideWidthPct: pick([null, 15, 50, 14, 51, 33.7, "x", 1e999]),
          panelHeightsPx: pick([null, 42, "x", [], { editor: 200, trace: 2000, final: 160 },
            { editor: 199, trace: 2001, final: 159 }, { trace: "wide", final: 300.6 }]),
          bottomHeightPx: pick([null, 240, 900, 100, 5000]) };
    const out = normalizeLayoutSettings(JSON.parse(JSON.stringify(inp ?? null)));
    const all = [...out.slots.side, ...out.slots.bottom];
    assert.equal(all.length, 3);
    assert.equal(new Set(all).size, 3);
    assert.ok(all.every((p) => LAYOUT_PANELS.includes(p)));
    if (out.sideWidthPct !== null) assert.ok(out.sideWidthPct >= 15 && out.sideWidthPct <= 50);
    // bottomHeightPx は移行読取り専用で、正規化後の形には残らない。
    assert.ok(!("bottomHeightPx" in out));
    for (const [key, min, max] of [["editor", 200, 2000], ["trace", 200, 2000], ["final", 160, 2000], ["chart", 160, 2000]]) {
      const v = out.panelHeightsPx[key];
      if (v !== null) assert.ok(v >= min && v <= max, `${key}=${v}`);
    }
    assert.equal(JSON.stringify(normalizeLayoutSettings(out)), JSON.stringify(out), "冪等であること");
    assert.equal({}.polluted, undefined);
  }
});

test("R9設定: 保存が失敗しても例外を投げず、値は検証済みの形で返る", () => {
  const failing = makeStorage({}, true);
  const v = setLayoutSettings({ slots: { side: ["final"], bottom: ["trace", "used"] }, sideWidthPct: 30, bottomHeightPx: 300 }, failing);
  assert.deepEqual(v.slots.side, ["final"]);
  // 旧 bottomHeightPx 300 は按分結果が下限未満のため標準へ畳まれ、出力に残らない。
  assert.deepEqual(v.panelHeightsPx, { editor: null, trace: null, final: null, chart: null, image: null });
  assert.ok(!("bottomHeightPx" in v));
  assert.equal(getLayoutSettings(makeStorage({ [LAYOUT_STORAGE_KEY]: "{broken" })).sideWidthPct, null);
});
