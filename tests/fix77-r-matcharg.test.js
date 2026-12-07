// 修正バッチ77・R-MATCHARG レーン回帰テスト（集中ラウンド F2 の是正）
// 対象:
// - F2-R-MATCHARG-01（P3）: formatC の marks=list(NA_character_) に
//   drop0trailing=TRUE を併用すると、実 R 4.3.3 は先行停止せず経路
//   分岐する（未使用経路では値を返し、decimal.mark／small.mark では
//   文字列 "NA" を挿入し、使用経路では "non-character argument" で
//   停止）。バッチ76の「経路によらず先行停止」一般化がこれを上書き
//   していたため、スカラ真値併用時は先行停止を外し従来経路へ委ねる。
//   対照の drop0trailing=FALSE 形・論理 NA 形は不変。
// - F2-R-MATCHARG-02（P3）: union の非空結果で空引数の .ctype 階層
//   寄与が落ちていた（実 R の union は c()＋unique のため空引数も
//   階層に寄与する）。元の両引数から目標階層を求めて昇格させる。
// - F2-R-MATCHARG-03（P3）: c() の型階層昇格で、昇格先 character が
//   空引数由来かつ数値・複素の兄弟要素があると、論理要素が数値化を
//   経て文字列化されていた。character 昇格は実要素から直接文字列化
//   する。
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

/* ===== F2-01: formatC marks=list(NA_character_) × drop0trailing=TRUE ===== */

test("F2-01: drop0trailing=TRUE 併用時は未使用経路の big.mark が値を返す", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(NA_character_), drop0trailing=TRUE, format='f')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(NA_character_), drop0trailing=TRUE, format='g')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(NA_character_), drop0trailing=TRUE)`), ["999.5"]);
  // small.mark の未使用形も値を返す（実 R 実測）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=list(NA_character_), drop0trailing=TRUE, format='f')`), ["999.5"]);
  // 数値の真値（1）でも実 R は同じ経路分岐になる（実測）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(NA_character_), drop0trailing=1, format='f')`), ["999.5"]);
});

test("F2-01: drop0trailing=TRUE 併用時は decimal.mark／small.mark が \"NA\" を挿入する", async () => {
  assert.deepEqual(await rVal(`x <- formatC(1.5, decimal.mark=list(NA_character_), drop0trailing=TRUE, format='f')`), ["1NA5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(NA_character_), drop0trailing=TRUE, format='f')`), ["999NA5"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.678901, small.mark=list(NA_character_), drop0trailing=TRUE, format='f', digits=8)`), ["12345.67890NA1"]);
});

test("F2-01: drop0trailing=TRUE 併用時の使用経路 big.mark は non-character で停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=list(NA_character_), drop0trailing=TRUE, format='f')`), "non-character argument");
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=list(NA_character_), drop0trailing=TRUE, format='g')`), "non-character argument");
});

test("F2-01: 対照（drop0trailing=FALSE 形・論理 NA 形・文字パス）は不変", async () => {
  // drop0trailing=FALSE 形は両者とも先行停止で一致（バッチ76是正形）。
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(NA_character_), drop0trailing=FALSE, format='f')`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=list(NA_character_), format='f')`), MISSING);
  // 論理 NA 形 list(NA) の drop0trailing=TRUE 併用は実 R と全形一致。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(NA), drop0trailing=TRUE, format='f')`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1.5, decimal.mark=list(NA), drop0trailing=TRUE, format='f')`), ["1NA5"]);
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=list(NA), drop0trailing=TRUE, format='f')`), "non-character argument");
  // 文字パスは実 R も prettyNum に到達せず値を返す（実測）。
  assert.deepEqual(await rVal(`x <- formatC("abc", big.mark=list(NA_character_), drop0trailing=TRUE)`), ["abc"]);
});

/* ===== F2-02: union の非空結果での空引数の階層寄与 ===== */

test("F2-02: union の非空結果は空 character 引数へ昇格する", async () => {
  assert.deepEqual(await rVal(`x <- union(character(0), 1)`), ["1"]);
  assert.deepEqual(await rVal(`x <- union(1, character(0))`), ["1"]);
  assert.deepEqual(await rVal(`x <- union(character(0), c(1, 2))`), ["1", "2"]);
  assert.deepEqual(await rVal(`x <- union(character(0), 1.5)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- union(character(0), TRUE)`), ["TRUE"]);
  assert.deepEqual(await rVal(`x <- union(character(0), FALSE)`), ["FALSE"]);
  assert.deepEqual(await rVal(`x <- union(character(0), c(TRUE, FALSE))`), ["TRUE", "FALSE"]);
  assert.equal(await rVal(`x <- typeof(union(character(0), NA))`), "character");
});

test("F2-02: union の非空結果は空 complex 引数へ昇格する", async () => {
  assert.equal(await rVal(`x <- typeof(union(complex(0), 1))`), "complex");
  assert.equal(await rVal(`x <- typeof(union(complex(0), TRUE))`), "complex");
  // 複合形：空結果の集合演算を経由しても寄与が届く（実 R 実測）。
  assert.equal(await rVal(`x <- typeof(union(intersect(character(0), character(0)), 1))`), "character");
  assert.equal(await rVal(`x <- typeof(union(setdiff(character(0), character(0)), 1))`), "character");
});

test("F2-02: 対照（空結果形・通常昇格・intersect／setdiff）は不変", async () => {
  assert.equal(await rVal(`x <- typeof(union(character(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(union(complex(0), logical(0)))`), "complex");
  assert.deepEqual(await rVal(`x <- union(logical(0), 1)`), [1]);
  assert.deepEqual(await rVal(`x <- union(numeric(0), TRUE)`), [1]);
  assert.deepEqual(await rVal(`x <- union(character(0), "a")`), ["a"]);
  assert.deepEqual(await rVal(`x <- union(c(1, 2), 2)`), [1, 2]);
  assert.deepEqual(await rVal(`x <- setdiff(1, character(0))`), [1]);
  assert.equal(await rVal(`x <- typeof(intersect(character(0), "a"))`), "character");
});

/* ===== F2-03: c() 昇格で論理要素は直接文字列化される ===== */

test("F2-03: 空 character＋数値・複素兄弟では論理要素が直接文字列化される", async () => {
  assert.deepEqual(await rVal(`x <- c(character(0), TRUE, 1.5)`), ["TRUE", "1.5"]);
  assert.deepEqual(await rVal(`x <- c(character(0), 1.5, TRUE)`), ["1.5", "TRUE"]);
  assert.deepEqual(await rVal(`x <- c(character(0), 1, TRUE)`), ["1", "TRUE"]);
  assert.deepEqual(await rVal(`x <- c(character(0), FALSE, 1.5)`), ["FALSE", "1.5"]);
  assert.deepEqual(await rVal(`x <- c(character(0), TRUE, 1+2i)`), ["TRUE", "1+2i"]);
  // NA 兄弟との混合でも論理は直接文字列化され NA は NA のまま（実測）。
  assert.equal(await rVal(`x <- typeof(c(character(0), TRUE, NA_real_))`), "character");
  assert.deepEqual(await rVal(`x <- c(character(0), TRUE, NA_real_)[1]`), ["TRUE"]);
  assert.deepEqual(await rVal(`x <- c(character(0), NA, 1.5)[2]`), ["1.5"]);
});

test("F2-03: 対照（論理兄弟のみ・非空 character 兄弟・数値昇格）は不変", async () => {
  assert.deepEqual(await rVal(`x <- c(character(0), TRUE)`), ["TRUE"]);
  assert.deepEqual(await rVal(`x <- c(character(0), FALSE)`), ["FALSE"]);
  assert.deepEqual(await rVal(`x <- c("a", TRUE)`), ["a", "TRUE"]);
  assert.deepEqual(await rVal(`x <- c(numeric(0), TRUE)`), [1]);
  assert.equal(await rVal(`x <- typeof(c(complex(0), TRUE, 1.5))`), "complex");
});
