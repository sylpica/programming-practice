// バッチ109 misc レーン：用語集完全性候補9件の実体化ピン。
// 監査37 §3-13（fref3 列挙）の9語が、当該種別の合成用語集（基礎＋高度差分）に
// 到達可能であること、言及件数が監査値と一致すること、総数が 330→339 に
// 増えたこと、重複（mergeCatalog の problems）が無いことを固定する。
// バッチ113 ピン追随（統括裁定）：stubs レーンが python スタブ説明928件を実体化
// したことで python の言及件数が増加した（名前空間 29→75、再帰 20→24）。
// ベース 8a1e6488／stubs レーン単独ツリー／統合ツリーの3点実測で帰属を確定した
// （他種別は全件ベース一致、用語集総数 339・ユニーク 288・problems 0 は不変）。
// バッチ117 ピン追随（統括裁定）：RG-1564 の是正で print.rpart の理由文が
// 「rpart オブジェクト（再帰分割・回帰木の適合結果）を前提とするため」となり
// （rpart = Recursive Partitioning で事実として正しい）、r の「再帰」言及が
// 12→13 に増加した。是正107件の新旧文面で「再帰」の含有が変わるのはこの1件
// のみであることを全件照合で帰属確定した（他件数・総数 339・ユニーク 288・
// problems 0 は不変）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definitions, advancedOnlyDefinitions } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const TARGETS = {
  r: { "因子": 69, "再帰": 13 },
  python: { "名前空間": 75, "再帰": 24, "スライス": 11 },
  javascript: { "非同期": 25 },
  cpp: { "仮想関数": 15, "オーバーロード": 12 },
  csharp: { "デリゲート": 33 },
};
const EXPECTED_GLO = { r: 20, python: 47, javascript: 27, cpp: 20, csharp: 29 };

const merged = new Map();
for (const def of [...definitions, ...advancedOnlyDefinitions]) {
  const adv = await loadAdvanced(def, { refresh: true });
  merged.set(def.id, mergeCatalog(def, adv));
}

test("fix109-misc: 用語集総数 339・ユニーク 288語", () => {
  let total = 0;
  const byWord = new Map();
  for (const [id, m] of merged) {
    total += m.glossary.length;
    for (const g of m.glossary) {
      const w = Array.isArray(g) ? g[0] : g.word;
      if (!byWord.has(w)) byWord.set(w, new Set());
      byWord.get(w).add(id);
    }
  }
  assert.equal(total, 339);
  assert.equal(byWord.size, 288);
});

test("fix109-misc: 候補9語が当該種別の用語集に到達可能で言及件数が一致", () => {
  for (const [id, words] of Object.entries(TARGETS)) {
    const m = merged.get(id);
    assert.equal(m.glossary.length, EXPECTED_GLO[id], `${id} glossary count`);
    assert.deepEqual(m.problems || [], [], `${id} merge problems`);
    const gloWords = new Set(m.glossary.map((g) => (Array.isArray(g) ? g[0] : g.word)));
    for (const [w, mentions] of Object.entries(words)) {
      assert.ok(gloWords.has(w), `${id} glossary must contain ${w}`);
      let c = 0;
      for (const r of m.reference) if ((r.description + " " + (r.caution || "")).includes(w)) c++;
      assert.equal(c, mentions, `${id} ${w} mentions`);
      const entry = m.glossary.find((g) => (Array.isArray(g) ? g[0] : g.word) === w);
      const defText = Array.isArray(entry) ? entry[1] : entry.def;
      assert.ok(typeof defText === "string" && defText.length >= 30, `${id} ${w} definition must be substantive`);
    }
  }
});
