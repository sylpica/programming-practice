// バッチ109 misc レーン：Python スタブ説明の実体化分（72件）と
// SAFE_BIG 未使用残存の除去（監査37 §3-14・§3-16）のピン。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { definitions, advancedOnlyDefinitions } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const FLESHED_MODULES = ["mimetypes", "netrc", "urllib.parse", "urllib.robotparser", "email.encoders"];

test("fix109-misc: 実体化した5モジュール群にスタブ説明が残らない", async () => {
  let fleshed = 0;
  let stubTotal = 0;
  for (const def of [...definitions, ...advancedOnlyDefinitions]) {
    const adv = await loadAdvanced(def, { refresh: true });
    const m = mergeCatalog(def, adv);
    for (const r of m.reference) {
      if ((r.description || "").includes("詳細は公式ドキュメントを参照")) {
        stubTotal++;
        assert.ok(!FLESHED_MODULES.some((p) => r.name === p || r.name.startsWith(p + ".")), `stub remains: ${r.name}`);
      } else if (def.id === "python" && FLESHED_MODULES.some((p) => r.name === p || r.name.startsWith(p + "."))) {
        fleshed++;
      }
    }
  }
  assert.equal(fleshed, 72, "fleshed-out item count");
  assert.equal(stubTotal, 6, "remaining stub count (1006 - 72 - 928 fleshed out in batch113; only annotationlib 6 remain, no oracle in CPython 3.12.3)");
});

test("fix109-misc: SAFE_BIG は js/ 全体に出現しない（未使用残存の除去）", () => {
  const hits = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir)) {
      const p = dir + "/" + e;
      if (statSync(p).isDirectory()) walk(p);
      else if (e.endsWith(".js") && readFileSync(p, "utf8").includes("SAFE_BIG")) hits.push(p);
    }
  };
  walk(new URL("../js", import.meta.url).pathname);
  assert.deepEqual(hits, []);
});
