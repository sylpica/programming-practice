// 修正バッチ75・R-MATCHARG レーン回帰テスト（第31試行監査の是正）
// 対象:
// - R-MATCHARG-R32-01（P3）: 空ベクトルの .ctype 伝播の一般形残存
//   第2波。バッチ74是正の12形の外側で as.logical／sprintf／gsub／
//   sub／unlist／matrix の6経路10形が型を失い typeof が "double" に
//   戻っていた（実 R は型保持）。入れ子形（gsub∘toupper）も含む。
// - UC-R-MATCHARG-R32-01（統括裁定で欠陥化）: prettyNum の
//   big.mark=list(NA)（論理 NA 要素）が使用経路によらず
//   "missing value where TRUE/FALSE needed" で先行停止していた。
//   実 R 4.3.3: prettyNum(999, big.mark=list(NA)) は "999"（区切り
//   不発生で素通り）、prettyNum(1000, ...) は "non-character
//   argument"。marks 検証を使用経路条件へ一般化して是正。
//   スカラ NA 形・list(NA_character_) 形の一致は維持。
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

/* ================= R32-01: 空ベクトルの型保持（6経路） ================= */

test("R32-01: as.logical の空結果は logical を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(as.logical(character(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(as.logical(logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(as.logical(numeric(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(as.logical(complex(0)))`), "logical");
  // 非空の通常変換は不変（対照）。
  assert.deepEqual(await rVal(`x <- as.logical(c("TRUE", "FALSE"))`), [true, false]);
  assert.deepEqual(await rVal(`x <- is.na(as.logical("x"))`), [true]);
});

test("R32-01: sprintf の空結果は character を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(sprintf("%s", character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(sprintf("%s", logical(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(sprintf(character(0), "x"))`), "character");
  // 非空の通常整形は不変（対照）。
  assert.deepEqual(await rVal(`x <- sprintf("%d-%s", 3, "a")`), ["3-a"]);
});

test("R32-01: sub／gsub の空結果は character を保持する（入れ子含む）", async () => {
  assert.equal(await rVal(`x <- typeof(gsub("a", "b", character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(sub("a", "b", character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(gsub("a", "b", logical(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(gsub("a", "b", toupper(character(0))))`), "character");
  // 非空の通常置換は不変（対照）。
  assert.deepEqual(await rVal(`x <- gsub("a", "b", "banana")`), ["bbnbnb"]);
});

test("R32-01: unlist の空結果は要素型を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(unlist(list(character(0))))`), "character");
  assert.equal(await rVal(`x <- typeof(unlist(list(logical(0))))`), "logical");
  assert.equal(await rVal(`x <- typeof(unlist(list(numeric(0))))`), "double");
  assert.equal(await rVal(`x <- typeof(unlist(list(complex(0))))`), "complex");
  // 混合は型階層で昇格し、入れ子リストからも伝播する。
  assert.equal(await rVal(`x <- typeof(unlist(list(character(0), logical(0))))`), "character");
  assert.equal(await rVal(`x <- typeof(unlist(list(list(character(0)))))`), "character");
  // リストでない直接形。
  assert.equal(await rVal(`x <- typeof(unlist(character(0)))`), "character");
  // NULL のみの従来挙動は不変（対照）。
  assert.equal(await rVal(`x <- is.null(unlist(list()))`), true);
  assert.equal(await rVal(`x <- is.null(unlist(list(NULL)))`), true);
  // 非空の通常平坦化は不変（対照）。
  assert.deepEqual(await rVal(`x <- unlist(list(1, "a"))`), ["1", "a"]);
});

test("R32-01: matrix の要素数0でもデータ型を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(matrix(character(0), 0, 2))`), "character");
  assert.equal(await rVal(`x <- typeof(matrix(logical(0), 0, 2))`), "logical");
  assert.equal(await rVal(`x <- typeof(matrix(numeric(0), 0, 2))`), "double");
  assert.equal(await rVal(`x <- typeof(matrix(complex(0), 0, 2))`), "complex");
  assert.equal(await rVal(`x <- typeof(matrix(character(0), 2, 0))`), "character");
  assert.equal(await rVal(`x <- typeof(matrix("a", 0, 2))`), "character");
  assert.equal(await rVal(`x <- typeof(matrix(NA, 0, 2))`), "logical");
  // class は従来どおり matrix／array（対照）。
  assert.deepEqual(await rVal(`x <- class(matrix(character(0), 0, 2))`), ["matrix", "array"]);
  // 非空の通常生成は不変（対照）。
  assert.equal(await rVal(`x <- typeof(matrix(1:4, 2, 2))`), "double");
});

/* ============ UC-R32-01: prettyNum の list(NA) は使用経路条件 ============ */

test("UC-R32-01: big.mark=list(NA) は区切り発生時のみ non-character で停止", async () => {
  // 区切り不発生は素通り（実 R 4.3.3 実測）。
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=list(NA))`), ["999"]);
  // 区切り発生時は "non-character argument"（実 R 4.3.3 実測）。
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=list(NA))`), "non-character argument");
  // NA_real_／NA_integer_ も同じ遅延形。
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=list(NA_real_))`), ["999"]);
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=list(NA_real_))`), "non-character argument");
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=list(NA_integer_))`), ["999"]);
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=list(NA_integer_))`), "non-character argument");
});

test("UC-R32-01: small.mark=list(NA) は文字列 NA として実際に使われる", async () => {
  // 挿入位置が無ければ素通り、あれば "NA" が挿入される（実 R 実測）。
  assert.deepEqual(await rVal(`x <- prettyNum(12345.6, small.mark=list(NA))`), ["12345.6"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=list(NA), small.interval=1)`), ["12345.6NA8"]);
});

test("UC-R32-01: list(NA_character_) とスカラ NA の先行停止は維持", async () => {
  assert.equal(await rMsg(`x <- prettyNum(999, big.mark=list(NA_character_))`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=list(NA_character_))`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(12345.678901, small.mark=list(NA_character_), small.interval=1)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(999, big.mark=NA)`), "missing value where TRUE/FALSE needed");
  // 文字 mark の list 形は従来どおり（対照・バッチ74到達）。
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=list(','))`), ["999"]);
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=list(','))`), "non-character argument");
});
