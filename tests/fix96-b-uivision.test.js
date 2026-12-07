// B96 クラスタB 家族：UiVision（F20-UV-1〜4）
// 空引数コマンドは真因（引数不足）を名指しし、空名の「ありません／
// 見つかりません」を表示しない。名前のある不存在形・正常形は従来どおり。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
const OPEN = cmd("open", "https://example.test/form");
async function runUiv(cmds) {
  const d = await ready("uivision");
  const m = structuredClone(d.model.defaults);
  const page = m.pages["https://example.test/form"];
  page.title = "フォーム画面";
  Object.assign(page.elements, {
    "id=country": { tag: "select", value: "", options: [{ label: "日本", value: "jp" }, { label: "アメリカ", value: "us" }] },
    "id=msg": { tag: "div", text: "処理が完了しました" },
  });
  m.csvs = { "data.csv": "a,b\n1,2" };
  return d.simulate(JSON.stringify({ Name: "m", Commands: cmds }), m);
}
const errOf = (r) => r.error?.message ?? r.paths?.[0]?.error?.message ?? null;

test("B96 F20-UV-1: open の空 Target は URL 未指定を名指し", async () => {
  for (const t of ["", " "]) {
    const r = await runUiv([cmd("open", t)]);
    assert.ok(String(errOf(r)).includes("Targetが必要です"), `open '${t}' => ${errOf(r)}`);
  }
  let r = await runUiv([cmd("open", "https://example.test/nope")]);
  assert.ok(String(errOf(r)).includes("モデルにページがありません：https://example.test/nope"), String(errOf(r)));
  r = await runUiv([OPEN]);
  assert.equal(errOf(r), null, String(errOf(r)));
});

test("B96 F20-UV-2: select 系の空 Value は選択肢未指定を名指し", async () => {
  for (const c of ["select", "addSelection", "removeSelection"]) {
    const r = await runUiv([OPEN, cmd(c, "id=country", "")]);
    assert.ok(String(errOf(r)).includes("Valueが必要です"), `${c} => ${errOf(r)}`);
    assert.ok(!String(errOf(r)).includes("見つかりません："), `${c} => ${errOf(r)}`);
  }
  let r = await runUiv([OPEN, cmd("select", "id=country", "label=フランス")]);
  assert.ok(String(errOf(r)).includes("選択肢が見つかりません：label=フランス"), String(errOf(r)));
  r = await runUiv([OPEN, cmd("select", "id=country", "label=日本")]);
  assert.equal(errOf(r), null, String(errOf(r)));
});

test("B96 F20-UV-3: csvRead／csvReadArray の空 Target はファイル名未指定を名指し", async () => {
  for (const [c, v] of [["csvRead", ""], ["csvReadArray", "arr"]]) {
    const r = await runUiv([OPEN, cmd(c, "", v)]);
    assert.ok(String(errOf(r)).includes("Targetが必要です"), `${c} => ${errOf(r)}`);
  }
  let r = await runUiv([OPEN, cmd("csvRead", "nope.csv")]);
  assert.ok(String(errOf(r)).includes("モデルにCSVがありません：nope.csv"), String(errOf(r)));
  r = await runUiv([OPEN, cmd("csvRead", "data.csv")]);
  assert.equal(errOf(r), null, String(errOf(r)));
});

test("B96 F20-UV-4: wait 系の空 Target はロケーター未指定を名指し", async () => {
  for (const c of ["waitForElementPresent", "waitForElementToLoad", "waitForVisible"]) {
    const r = await runUiv([OPEN, cmd(c, "")]);
    assert.ok(String(errOf(r)).includes("Targetが必要です"), `${c} => ${errOf(r)}`);
  }
  let r = await runUiv([OPEN, cmd("waitForElementPresent", "id=nope")]);
  assert.ok(String(errOf(r)).includes("要素が見つかりません"), String(errOf(r)));
  assert.ok(String(errOf(r)).includes("id=nope"), String(errOf(r)));
  r = await runUiv([OPEN, cmd("waitForElementPresent", "id=msg")]);
  assert.equal(errOf(r), null, String(errOf(r)));
});
