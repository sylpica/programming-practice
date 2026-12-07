// 修正バッチ75・R-PMATCH レーン回帰テスト（第32試行監査の是正）
// 対象（全て実 R 4.3.3 実測で期待値を確定）:
// - R-PMATCH-R32-01（P3）: prettyNum の全要素 NA_complex_ ベクトル
//   （単体含む）で複素フィールド幅（2*width+2）が効かず単体幅 width
//   のままだった（バッチ74 RG-1092 の部分固定の残存）。実 R では
//   複素フィールド幅はベクトルの型自体で決まるため、型の根拠を
//   .ctype = "complex"／複素数要素／複素数型 NA センチネル
//   （NA_complex_ 由来）の3系統から判定するよう是正した。あわせて
//   c() の全 NA 結合（NA_complex_ を含む形）・複素数ベクトルの
//   添字結果・rep の反復結果でも複素数型が保持されるようにした
//   （同一機構の一般形）。
// 保持: formatC の型付き NA（UC-R-PMATCH-R32-01、開示済みモデル
// 限界）は不変。digits=numeric(0) の停止文言差（UC-R-PMATCH-R32-02、
// 統括裁定で保持）も不変。typeof(NA_complex_) 単体の "logical" 等、
// 型なし NA としての振る舞いも変えない。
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
const rVal = async (code) => {
  const r = await runR(code);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return r.paths[0].vars.x;
};

const na22 = " ".repeat(20) + "NA";

/* ================= R32-01: 全 NA_complex_ の複素フィールド幅 ================= */

test("R32-01: prettyNum(NA_complex_) 単体が複素フィールド幅 2*width+2 になる", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_, width=10)`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_, width=5)`), [" ".repeat(10) + "NA"]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_, width=22)`), [" ".repeat(44) + "NA"]);
  // width なしでは "NA" のまま。
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_)`), ["NA"]);
  // 変数経由でも型が残る。
  assert.deepEqual(await rVal(`z <- NA_complex_\nx <- prettyNum(z, width=10)`), [na22]);
});

test("R32-01: justify／na.encode に依らず複素フィールド幅になる", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_, width=10, justify="left")`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_, width=10, justify="centre")`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_, width=10, justify="none")`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_, width=10, na.encode=FALSE)`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA_complex_, width=10, big.mark=",")`), [na22]);
});

test("R32-01: 全要素 NA_complex_ ベクトルは全要素とも複素フィールド幅になる", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(c(NA_complex_, NA_complex_), width=10)`), [na22, na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(NA_complex_), width=10)`), [na22]);
  // 型なし NA／NA_real_ との混合でも、実 R ではベクトル全体が
  // 複素数型になるため全要素とも複素フィールド幅。
  assert.deepEqual(await rVal(`x <- prettyNum(c(NA, NA_complex_), width=10)`), [na22, na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(NA_complex_, NA_real_), width=10)`), [na22, na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(rep(NA_complex_, 2), width=10)`), [na22, na22]);
});

test("R32-01: 複素数型のまま全 NA になる一般形（添字・rep）も複素フィールド幅", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(rep(as.complex(NA), 2), width=10)`), [na22, na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1+1i, NA)[2], width=10)`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1+1i, NA)[c(2, 2)], width=10)`), [na22, na22]);
  assert.deepEqual(await rVal(`x <- prettyNum((1+1i)[NA], width=10)`), [na22]);
});

test("R32-01: 対照（混合ベクトルの一致維持・非複素 NA は単体幅のまま）", async () => {
  // バッチ74で一致していた混合形は不変。
  assert.deepEqual(await rVal(`x <- prettyNum(c(1.5+2.5i, NA_complex_), width=10)`), [
    "       1.5+       2.5i",
    na22,
  ]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(NA_complex_, 1.5+2.5i), width=10)`), [
    na22,
    "       1.5+       2.5i",
  ]);
  assert.deepEqual(await rVal(`x <- prettyNum(as.complex(NA), width=10)`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA+0i, width=10)`), [na22]);
  // 非複素の NA は従来どおり単体幅。
  assert.deepEqual(await rVal(`x <- prettyNum(NA_real_, width=10)`), ["        NA"]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA, width=10)`), ["        NA"]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA_integer_, width=10)`), ["        NA"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(NA, NA), width=10)`), ["        NA", "        NA"]);
});

test("R32-01: 保持境界（formatC の型付き NA・typeof 単体は不変）", async () => {
  // UC-R-PMATCH-R32-01（開示済みモデル限界）: formatC は従来どおり
  // "NA" を返す（実 R は停止するが、本バッチでは変更しない）。
  assert.deepEqual(await rVal(`x <- formatC(NA_complex_)`), ["NA"]);
  assert.deepEqual(await rVal(`x <- formatC(NA)`), ["NA"]);
  assert.deepEqual(await rVal(`x <- formatC(NA_complex_, width=10)`), ["        NA"]);
  // NA_complex_ 単体の型なし NA としての振る舞いは変えない。
  assert.equal(await rVal(`x <- typeof(NA_complex_)`), "logical");
  assert.deepEqual(await rVal(`x <- is.na(NA_complex_)`), [true]);
  assert.deepEqual(await rVal(`x <- is.na(c(NA_complex_, 1+1i))`), [true, false]);
});
