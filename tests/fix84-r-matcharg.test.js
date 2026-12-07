// B84 クラスタB（R-MATCHARG）
// F9-RM-01〜04＋F9-G05-08（台帳 RG-1208、全 P3）の固定確認。
// 期待値は実 R 4.3.3（実体バイナリ直接実行）で本バッチで再実測した
// もの。警告は trace の kind="warning" 項目として照合する。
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
const rMsg = async (code) => {
  const r = await runR(code);
  return rErr(r)?.message ?? null;
};
const rWarns = async (code) => {
  const r = await runR(code);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return (r.paths[0].trace || []).filter((t) => t.kind === "warning").map((t) => t.text);
};
const MISSING = "missing value where TRUE/FALSE needed";
const CONFUSE = "'big.mark' and 'decimal.mark' are both ',', which could be confusing";

test("B84 RM-01: スカラ NA mark の非挿入形は他条件の経路を塞がない（併存形）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA, decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_character_, decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA_integer_, decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NA, small.mark=" ", format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=NA, decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=NA, small.mark=" ")`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, small.mark=NA, big.mark=",")`), ["999.5"]);
  // 保持境界：NA mark 単独・長さ0併用は両者 missing のまま
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NA, format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NA, decimal.mark=character(0), format="f")`), MISSING);
});

test("B84 RM-02: list 包みの長さ0型付きベクトルは型名形に文字列化される（入れ子含む）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(character(0)), format="f", drop0trailing=TRUE)`), ["999character(0)5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(numeric(0)), format="f")`), ["999numeric(0)5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(logical(0)), format="f", drop0trailing=TRUE)`), ["999logical(0)5"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.567891, small.mark=list(character(0)), format="f", digits=6)`), ["1234.56789character(0)1"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(list(character(0))), format="f", drop0trailing=TRUE)`), ["999list(character(0))5"]);
  // 対照：list(NULL)／list(",") は従来どおり
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(","), format="f")`), ["999,5000"]);
});

test("B84 RM-03: 両 mark 同種長さ0＋委譲形で警告 character(0)（組合せ行列）", async () => {
  const combos = [
    [`character(0)`, `character(0)`, 1], [`numeric(0)`, `numeric(0)`, 1],
    [`integer(0)`, `integer(0)`, 1], [`logical(0)`, `logical(0)`, 1],
    [`NULL`, `NULL`, 1], [`list()`, `list()`, 1],
    [`character(0)`, `numeric(0)`, 0], [`character(0)`, `NULL`, 0],
    [`list()`, `character(0)`, 0],
  ];
  for (const [dm, bm, n] of combos) {
    const warns = await rWarns(`x <- formatC(999.5, big.mark=${bm}, decimal.mark=${dm}, format="f", drop0trailing=TRUE)`);
    assert.equal(warns.filter((w) => w === "character(0)").length, n, `${dm} x ${bm}: ${JSON.stringify(warns)}`);
  }
  // 片方のみ長さ0では出ない
  const w1 = await rWarns(`x <- formatC(999.5, decimal.mark=character(0), format="f", drop0trailing=TRUE)`);
  assert.equal(w1.filter((w) => w === "character(0)").length, 0);
});

test("B84 RM-04: 混同警告は formatC で1回、prettyNum で2回", async () => {
  const wf = await rWarns(`x <- formatC(999.5, big.mark=",", decimal.mark=",", format="f")`);
  assert.equal(wf.filter((w) => w === CONFUSE).length, 1, JSON.stringify(wf));
  const wp = await rWarns(`x <- prettyNum(999.5, big.mark=",", decimal.mark=",")`);
  assert.equal(wp.filter((w) => w === CONFUSE).length, 2, JSON.stringify(wp));
});

test("B84 G05-08: decimal.mark=character(0) × drop0trailing × 整数値は NA が残る（境界維持）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(9995, format="f", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["9995NA"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="f", digits=2, decimal.mark=character(0), drop0trailing=TRUE)`), ["99955"]);
  assert.equal(await rMsg(`x <- formatC(9995, format="f", digits=2, decimal.mark=character(0), drop0trailing=FALSE)`), MISSING);
});
