// 修正バッチ135（U1／RG-1611）の回帰テスト。
//
// 欠陥：vba と r には advanced-manifest.js が無く、ローダーの manifest
// 探査が実ブラウザで 404＋コンソールエラーになっていた（第50試行 dui
// レーンのヘッドレス実測で観測確定、機能影響なし・advFailed は全種別0）。
// 是正：両種別に、従来の既定構成（DEFAULT_MANIFEST）と等価な宣言を持つ
// advanced-manifest.js を新設した。本テストは
//   (1) 両 manifest が実在し、advancedManifest が契約の形であること
//   (2) 宣言されたファイルが全て実在すること
//   (3) ローダー経由で missing／failed が空になり、読み込まれる高度
//       ファイルの集合が既定構成の3ファイル＋manifest 自身であること
//   (4) 集約内容（件数）が是正前の実効構成と一致すること
// を固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  loadAdvanced,
  clearAdvancedCache,
} from "../js/core/advanced-loader.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// 是正前の実効構成（修正バッチ135 レーンC の実測、c-before.json が正本）。
// loaded は既定3ファイル、集約件数は vba／r の高度差分の実数。
const EXPECTED = {
  vba: { ref: 201, overrides: 10, tpl: 6, gloss: 13 },
  r: { ref: 7579, overrides: 0, tpl: 7, gloss: 14 },
};
const DEFAULT_FILES = [
  "reference-advanced.js",
  "templates-advanced.js",
  "glossary-advanced.js",
];

for (const [id, exp] of Object.entries(EXPECTED)) {
  test(`fix135 U1: ${id} の advanced-manifest が実在し宣言が妥当`, async () => {
    const dir = join(ROOT, "js/types", id);
    const manifestPath = join(dir, "advanced-manifest.js");
    assert.ok(existsSync(manifestPath), `${id}: advanced-manifest.js が無い`);
    const mod = await import(pathToFileURL(manifestPath).href);
    const m = mod.advancedManifest;
    assert.ok(
      m && typeof m === "object" && !Array.isArray(m),
      `${id}: advancedManifest がオブジェクトでない`,
    );
    // 宣言は既定構成と等価な範囲に限る（余分な engineFile 等を宣言しない）。
    assert.deepEqual(m.referenceParts, ["reference-advanced.js"]);
    assert.equal(m.templatesFile, "templates-advanced.js");
    assert.equal(m.glossaryFile, "glossary-advanced.js");
    assert.equal(m.engineFile ?? null, null);
    for (const f of [
      ...m.referenceParts,
      m.templatesFile,
      m.glossaryFile,
    ])
      assert.ok(existsSync(join(dir, f)), `${id}: 宣言ファイルが無い: ${f}`);
  });

  test(`fix135 U1: ${id} はローダーで missing／failed なし・内容不変`, async () => {
    clearAdvancedCache();
    const r = await loadAdvanced({ id });
    assert.deepEqual(r.missing, []);
    assert.deepEqual(r.failed, []);
    assert.deepEqual(
      [...r.loaded].sort(),
      ["advanced-manifest.js", ...DEFAULT_FILES].sort(),
    );
    assert.equal(r.referenceAdvanced.length, exp.ref);
    assert.equal(r.referenceOverrides.length, exp.overrides);
    assert.equal(r.templatesAdvanced.length, exp.tpl);
    assert.equal(r.glossaryAdvanced.length, exp.gloss);
    assert.equal(r.engineModule, null);
  });
}

test("fix135 U1: 全種別で advanced-manifest の missing が残らない", async () => {
  const { definitions, advancedOnlyDefinitions } = await import(
    "../js/types/registry.js"
  );
  for (const d of [...definitions, ...advancedOnlyDefinitions]) {
    clearAdvancedCache();
    const r = await loadAdvanced(d);
    assert.ok(
      !r.missing.includes("advanced-manifest.js"),
      `${d.id}: advanced-manifest.js が missing のまま`,
    );
    assert.deepEqual(r.failed, [], `${d.id}: failed が残る`);
  }
});
