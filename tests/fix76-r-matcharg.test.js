// 修正バッチ76・R-MATCHARG レーン回帰テスト（集中ラウンド F1 の是正）
// 対象:
// - F1-R-MATCHARG-01（P3）: formatC の marks=list(NA_character_) は
//   実 R 4.3.3 では使用経路によらず "missing value where TRUE/FALSE
//   needed" で停止するが、アプリは未使用経路で値を返し、
//   decimal.mark／small.mark では文字列 "NA" を挿入し、使用経路では
//   別文言 "non-character argument" で停止していた。バッチ75で
//   prettyNum 側に接続した欠落検査（引数ノードからの NA 種別復元）を
//   formatC 側へ一般化して是正。直接リテラル形が対象で、論理 NA 形
//   （list(NA)）の使用経路条件は維持する。
// - F1-R-MATCHARG-02（P3）: 空ベクトル .ctype 伝播の第3波。
//   intersect／setdiff／union の空結果が "double" に落ちる、c() の
//   型階層昇格で空引数が上位階層の形になると値の型自体が変わる、
//   duplicated の空結果が "double"（実は全入力で "logical"）。
// 期待値は実 R 4.3.3 実測に基づく。
import { test } from "node:test";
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
    const em = loaded?.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const h = em.applyAdvancedEngine(d, merged);
      if (h && h !== d) {
        if (typeof h.scan === "function") d.scan = h.scan;
        if (typeof h.simulate === "function") d.simulate = h.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}

const dR = await ready("r");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const rErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const rMsg = async (code) => {
  const r = await runR(code);
  return rErr(r)?.message ?? null;
};
const rVal = async (code) => {
  const r = await runR(code);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return r.paths[0].vars.x;
};
const MISSING = "missing value where TRUE/FALSE needed";

/* ===== F1-01: formatC の marks=list(NA_character_) は経路によらず停止 ===== */

test("F1-01: big.mark=list(NA_character_) は未使用経路でも停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(NA_character_), format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(NA_character_))`), MISSING);
});

test("F1-01: big.mark=list(NA_character_) は使用経路でも missing 文言で停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=list(NA_character_), format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=list(NA_character_), format='g')`), MISSING);
});

test("F1-01: decimal.mark／small.mark=list(NA_character_) は \"NA\" を挿入せず停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(1.5, decimal.mark=list(NA_character_), format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(12345.678901, small.mark=list(NA_character_), format='f', digits=8)`), MISSING);
});

test("F1-01: 論理 NA 形 list(NA) の使用経路条件は維持する（対照）", async () => {
  // 未使用経路は素通り、使用経路は "non-character argument"（実 R 実測）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(NA), format='f')`), ["999.5000"]);
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=list(NA), format='f')`), "non-character argument");
  // small.mark=list(NA) は "NA" が実際に挿入される（実 R 実測）。
  assert.deepEqual(await rVal(`x <- formatC(12345.678901, small.mark=list(NA), format='f', digits=8)`), ["12345.67890NA100"]);
  // 入れ子 list(list(NA_character_)) は実 R も素通り（実測）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(list(NA_character_)), format='f')`), ["999.5000"]);
  // 文字パスは実 R も prettyNum に到達せず値を返す（実測）。
  assert.deepEqual(await rVal(`x <- formatC("abc", big.mark=list(NA_character_))`), ["abc"]);
});

/* ===== F1-02(a): 集合演算の空結果の型保持 ===== */

test("F1-02: intersect／setdiff／union の空結果は型を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(intersect(character(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(setdiff(character(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(intersect(logical(0), logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(setdiff(logical(0), logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(union(logical(0), logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(union(character(0), character(0)))`), "character");
  // 混合形：union／intersect は両入力の昇格先、setdiff は x の型（実 R 実測）。
  assert.equal(await rVal(`x <- typeof(union(character(0), logical(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(intersect(character(0), numeric(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(setdiff(numeric(0), character(0)))`), "double");
  assert.equal(await rVal(`x <- typeof(union(numeric(0), logical(0)))`), "double");
  assert.equal(await rVal(`x <- typeof(union(complex(0), logical(0)))`), "complex");
  // 複合形：rep へも伝播する。
  assert.equal(await rVal(`x <- typeof(rep(intersect(character(0), character(0)), 1))`), "character");
  // 非空結果は不変（対照）。
  assert.deepEqual(await rVal(`x <- setdiff(c("a", "b"), 1)`), ["a", "b"]);
  assert.deepEqual(await rVal(`x <- union(c(1, 2), 2)`), [1, 2]);
});

/* ===== F1-02(b): c() の型階層昇格（空引数の階層寄与） ===== */

test("F1-02: c() は空引数の上位階層へ値を昇格させる", async () => {
  assert.deepEqual(await rVal(`x <- c(character(0), 1)`), ["1"]);
  assert.deepEqual(await rVal(`x <- c(character(0), TRUE)`), ["TRUE"]);
  assert.equal(await rVal(`x <- typeof(c(complex(0), 1))`), "complex");
  assert.equal(await rVal(`x <- typeof(c(character(0), 1+2i))`), "character");
  assert.equal(await rVal(`x <- typeof(c(complex(0), TRUE))`), "complex");
  // 変数経由の空引数も同じ（.ctype マーカーで寄与）。
  assert.equal(await rVal(`v <- character(0); x <- typeof(c(v, 1))`), "character");
  // 対照：非空引数側が上位階層の形・同階層形は不変。
  assert.equal(await rVal(`x <- typeof(c(logical(0), 1))`), "double");
  assert.equal(await rVal(`x <- typeof(c(numeric(0), "a"))`), "character");
  assert.deepEqual(await rVal(`x <- c(numeric(0), "a")`), ["a"]);
  // 空のみの結合は従来どおり長さ0で型保持（対照）。
  assert.equal(await rVal(`x <- typeof(c(character(0), character(0)))`), "character");
});

/* ===== F1-02(c): duplicated の空結果は logical ===== */

test("F1-02: duplicated の空結果は入力型によらず logical", async () => {
  assert.equal(await rVal(`x <- typeof(duplicated(character(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(duplicated(logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(duplicated(numeric(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(duplicated(complex(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(duplicated(matrix(character(0), 0, 2)))`), "logical");
  // 非空の通常判定は不変（対照）。
  assert.deepEqual(await rVal(`x <- duplicated(c(1, 2, 1))`), [false, false, true]);
});
