// 収束判定ラウンド第4試行 XDATA レーン（データ表面・文面）の回帰テスト。
//
// 検出欠陥（CONV-R5-XDATA）: 高度テンプレート8件（VBA 5件・UI.Vision 3件）に
// level が無く、高度モードのテンプレート選択肢が「undefined · タイトル」と
// 表示され、カードのレベル表記も空になっていた。app.js の renderTemplates は
// `${t.level} · ${t.title}` をそのまま描くため、level の欠落は利用者向け
// 文面への内部表現（undefined）の漏れになる。
// 本テストは全種類・両モードの全テンプレートに level が存在することを固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definitions, advancedOnlyDefinitions } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

test("conv-r5-xdata: 全種類・両モードの全テンプレートに level がある", async () => {
  for (const def of [...definitions, ...advancedOnlyDefinitions]) {
    for (const t of def.templates)
      assert.ok(
        typeof t.level === "string" && t.level.length > 0,
        `${def.id}/simple template=${t.id} has no level`,
      );
    const loaded = await loadAdvanced(def);
    const merged = mergeCatalog(
      { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
      loaded,
    );
    for (const t of merged.templates)
      assert.ok(
        typeof t.level === "string" && t.level.length > 0,
        `${def.id}/advanced template=${t.id} has no level`,
      );
  }
});

test("conv-r5-xdata: 是正した8件の level が種別の語彙で固定される", async () => {
  const expected = {
    vba: {
      "vba-adv-deadline": "応用",
      "vba-adv-format": "応用",
      "vba-adv-split-join": "実践",
      "vba-adv-loan": "応用",
      "vba-adv-branch": "実践",
    },
    uivision: {
      "ui-adv-assert": "実践",
      "ui-adv-csv-roundtrip": "応用",
      "ui-adv-do-loop": "実践",
    },
  };
  for (const [typeId, table] of Object.entries(expected)) {
    const def = [...definitions, ...advancedOnlyDefinitions].find((d) => d.id === typeId);
    const loaded = await loadAdvanced(def);
    const merged = mergeCatalog(
      { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
      loaded,
    );
    for (const [tid, level] of Object.entries(table)) {
      const t = merged.templates.find((x) => x.id === tid);
      assert.ok(t, `${typeId} template ${tid} missing`);
      assert.equal(t.level, level, `${typeId}/${tid}`);
      // 描画形（app.js renderTemplates の選択肢文面）に undefined が混ざらない。
      assert.ok(!`${t.level} · ${t.title}`.includes("undefined"), `${typeId}/${tid} renders undefined`);
    }
  }
});
