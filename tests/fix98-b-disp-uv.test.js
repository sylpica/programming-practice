// B98 クラスタB 家族1：UiVision 素オブジェクトの [object Object] 漏出
// （F22-DISP-UV、P2）。type／select／assertValue／storeText の4コマンド
// で、Value に素のオブジェクト {a:1} を直接置く形が文字列化されて
// 漏出していた（type／storeText は虚偽の成功を伴う）ことへの是正。
// 根拠：F22 DISP／UV 両レーンの逐語再現（現行・土台とも同一）。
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
    "id=country": { tag: "select", value: "", options: [{ label: "日本", value: "jp" }, { label: "アメリカ", value: "us" }] },
    "id=msg": { tag: "div", text: "処理が完了しました" },
    "id=name": { tag: "input", value: "x" },
    "id=result": { tag: "div", text: "結果テキスト" },
  });
  m.csvs = { "data.csv": "a,b\n1,2" };
  return d.simulate(JSON.stringify({ Name: "m", Commands: cmds }), m);
}
const uivErr = (r) => r.error?.message ?? r.paths?.[0]?.error?.message ?? null;
const PLAIN = { a: 1 };
const UNK = { kind: "unknown", source: "vb" };

test("B98 F22-DISP-UV: type の Value=素オブジェクトは成功扱いにせず名指しで止める", async () => {
  const r = await runUiv([OPEN, cmd("type", "id=name", PLAIN)]);
  assert.ok(String(uivErr(r)).includes("type：入力値にオブジェクトは指定できません"), String(uivErr(r)));
  assert.ok(!JSON.stringify(r).includes("[object Object]"));
  assert.equal(r.paths[0].vars["!statusOK"], false);
  // 要素の値は書き換わっていない
  assert.equal(r.paths[0].model.pages["https://example.test/form"].elements["id=name"].value, "x");
});

test("B98 F22-DISP-UV: select の Value=素オブジェクトは名指しで止める", async () => {
  for (const c of ["select", "addSelection", "removeSelection", "selectAndWait"]) {
    const r = await runUiv([OPEN, cmd(c, "id=country", PLAIN)]);
    assert.ok(String(uivErr(r)).includes("選択肢にオブジェクトは指定できません"), `${c} => ${uivErr(r)}`);
    assert.ok(!JSON.stringify(r).includes("[object Object]"), c);
  }
});

test("B98 F22-DISP-UV: assertValue／verifyValue の Value=素オブジェクトは確定不一致にしない", async () => {
  const r = await runUiv([OPEN, cmd("assertValue", "id=name", PLAIN)]);
  assert.ok(String(uivErr(r)).includes("assertValue：期待パターンにオブジェクトは指定できません"), String(uivErr(r)));
  assert.ok(!JSON.stringify(r).includes("[object Object]"));
  const rv = await runUiv([OPEN, cmd("verifyValue", "id=name", PLAIN)]);
  assert.ok(JSON.stringify(rv).includes("verifyValue：期待パターンにオブジェクトは指定できません"));
  assert.ok(!JSON.stringify(rv).includes("[object Object]"));
});

test("B98 F22-DISP-UV: storeText／storeValue の Value=素オブジェクトはその名前の変数を作らない", async () => {
  for (const c of ["storeText", "storeValue"]) {
    const r = await runUiv([OPEN, cmd(c, "id=result", PLAIN)]);
    assert.ok(String(uivErr(r)).includes(`${c}：保存先変数名にオブジェクトは指定できません`), `${c} => ${uivErr(r)}`);
    assert.ok(!JSON.stringify(r).includes("[object Object]"), c);
    assert.ok(!Object.keys(r.paths[0].vars).includes("[object Object]"), c);
  }
});

test("B98 F22-DISP-UV 隣接保持: 未確定オブジェクト形は未確認停止のまま、通常形は従来どおり", async () => {
  // 未確定形（バッチ97是正）は未確定のまま＝未確認停止を維持
  let r = await runUiv([OPEN, cmd("type", "id=name", UNK)]);
  assert.ok(String(uivErr(r)).includes("未確認：typeの入力値が確定していません"), String(uivErr(r)));
  r = await runUiv([OPEN, cmd("select", "id=country", UNK)]);
  assert.ok(String(uivErr(r)).includes("未確認"), String(uivErr(r)));
  r = await runUiv([OPEN, cmd("storeText", "id=result", UNK)]);
  assert.ok(String(uivErr(r)).includes("未確認：storeTextの保存先変数名が確定していません"), String(uivErr(r)));
  // 数値・真値・配列の文字列化は従来どおり（是正対象外の確定形）
  r = await runUiv([OPEN, cmd("type", "id=name", 123)]);
  assert.equal(uivErr(r), null, String(uivErr(r)));
  assert.equal(r.paths[0].model.pages["https://example.test/form"].elements["id=name"].value, "123");
  r = await runUiv([OPEN, cmd("type", "id=name", [1, 2])]);
  assert.equal(uivErr(r), null, String(uivErr(r)));
  assert.equal(r.paths[0].model.pages["https://example.test/form"].elements["id=name"].value, "1,2");
  // 正常形
  r = await runUiv([OPEN, cmd("select", "id=country", "label=日本")]);
  assert.equal(uivErr(r), null, String(uivErr(r)));
  r = await runUiv([OPEN, cmd("storeText", "id=result", "v")]);
  assert.equal(uivErr(r), null, String(uivErr(r)));
  assert.equal(r.paths[0].vars.v, "結果テキスト");
});
