// B98 クラスタB 家族2：UiVision 空名表示の未ガードサイト是正
// （F22-UV-01 csvsaveArray／F22-UV-02 forEach、ともに P3・UV-1 家族）。
// 変数名／配列名が空のとき「変数がありません：」と空名で表示し、
// 未指定である真因を名指さなかった。根拠：F22 UV レーン逐語再現。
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
  Object.assign(page.elements, {
    "id=msg": { tag: "div", text: "処理が完了しました" },
  });
  m.csvs = { "data.csv": "a,b\n1,2" };
  return d.simulate(JSON.stringify({ Name: "m", Commands: cmds }), m);
}
const uivErr = (r) => r.error?.message ?? r.paths?.[0]?.error?.message ?? null;

test("B98 F22-UV-01: csvsaveArray の変数名が空／空白なら未指定を名指す", async () => {
  for (const t of ["", " "]) {
    const r = await runUiv([OPEN, cmd("csvsaveArray", t, "out.csv")]);
    assert.ok(String(uivErr(r)).includes("csvsaveArray：Targetが必要です：変数名が指定されていません"), `'${t}' => ${uivErr(r)}`);
  }
  // 隣接保持：名前のある不存在変数は従来どおり名指し、ファイル名空も従来どおり
  let r = await runUiv([OPEN, cmd("csvsaveArray", "nosucharr", "out.csv")]);
  assert.ok(String(uivErr(r)).includes("csvsaveArray：変数がありません：nosucharr"), String(uivErr(r)));
  r = await runUiv([OPEN, cmd("csvsaveArray", "", "")]);
  assert.ok(String(uivErr(r)).includes("csvsaveArray：保存先のCSVファイル名が空です"), String(uivErr(r)));
  // 正常形：配列を用意すれば保存できる
  r = await runUiv([OPEN, cmd("csvReadArray", "data.csv", "arr"), cmd("csvsaveArray", "arr", "out.csv")]);
  assert.equal(uivErr(r), null, String(uivErr(r)));
});

test("B98 F22-UV-02: forEach の配列名が空／空白なら未指定を名指す", async () => {
  for (const t of ["", " ", "${}"]) {
    const r = await runUiv([OPEN, cmd("forEach", t, "item"), cmd("echo", "hi"), cmd("end")]);
    assert.ok(String(uivErr(r)).includes("forEach：Targetが必要です：配列変数の名前が指定されていません"), `'${t}' => ${uivErr(r)}`);
  }
  // 隣接保持：名前のある不存在配列は従来どおり名指し、反復変数空が先に立つ形も不変
  let r = await runUiv([OPEN, cmd("forEach", "nosucharr", "item"), cmd("echo", "hi"), cmd("end")]);
  assert.ok(String(uivErr(r)).includes("変数がありません：nosucharr"), String(uivErr(r)));
  r = await runUiv([OPEN, cmd("forEach", "", ""), cmd("echo", "hi"), cmd("end")]);
  assert.ok(String(uivErr(r)).includes("forEach：反復変数の名前が空です"), String(uivErr(r)));
  // 正常形：配列変数を用意すれば反復できる
  r = await runUiv([OPEN, cmd("csvReadArray", "data.csv", "arr"), cmd("forEach", "arr", "row"), cmd("echo", "hi"), cmd("end")]);
  assert.equal(uivErr(r), null, String(uivErr(r)));
});
