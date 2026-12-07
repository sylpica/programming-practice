// B87 クラスタB 家族4：R-MATCHARG N1〜N4
// 期待値は実 R 4.3.3（実体バイナリ直接実行）の一次実測。
// N1（P2）：interval の型・値域の誤受理家族。mark 非空の表面では
// 実 R は検査用パターン "[0-9]{interval+1,}" の構築で停止する。
// 論理形はグループ用パターンの構築で停止する（検査一致時のみ）。
// TRE の Out of memory 境界は interval+1 = 2559（実測）。
// N2（P3）：list 包み NA_character_ の委譲形の誤拒否。
// N3（P3）：format="fg" の桁上がり丸め。
// N4（P3）：interval=0／負数での整形（formatC の 0 は末尾1桁＋
// 2桁組、負数は間隔1相当、prettyNum の 0 は従来どおり）。
// 保持項目（番兵写像境界＝list 内部の変数経由 NA）には触れていない。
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
  return (r.paths[0].trace || []).filter((t) => t.kind === "warning").map((t) => t.text);
};
const TRE = "TRE pattern compilation error 'Invalid contents of {}'";
const TRE_OOM = "TRE pattern compilation error 'Out of memory'";
const BINOP = "non-numeric argument to binary operator";
const MISSING = "missing value where TRUE/FALSE needed";
const regexTest = (t) => `invalid regular expression '[0-9]{${t},}', reason 'Invalid contents of {}'`;

test("B87 N1: 非整数・Inf の interval は検査パターンで停止する（両表面）", async () => {
  for (const code of [
    `x <- prettyNum(9.5, big.mark=" ", big.interval=2.5)`,
    `x <- prettyNum(1234.5, big.mark=" ", big.interval=0.5)`,
    `x <- prettyNum(1234.5, big.mark=" ", big.interval=-2.5)`,
    `x <- prettyNum(1234.5, big.mark=" ", big.interval=Inf)`,
    `x <- prettyNum(1234.5, big.mark=" ", big.interval=-Inf)`,
    `x <- formatC(999.5, format="f", digits=6, big.mark=" ", big.interval=2.5)`,
    `x <- formatC(1234.5, format="e", digits=6, big.mark=" ", big.interval=2.5)`,
    `x <- formatC(1234.5, format="e", digits=6, small.mark=" ", small.interval=2.5)`,
    `x <- prettyNum(1.5, small.mark=" ", small.interval=2.5)`,
  ]) {
    const t = code.includes("0.5") && !code.includes("2.5") ? "1.5" : code.includes("-2.5") ? "-1.5" : code.includes("-Inf") ? "-Inf" : code.includes("Inf") ? "Inf" : "3.5";
    assert.equal(await rMsg(code), regexTest(t), code);
    assert.deepEqual(await rWarns(code), [TRE], code);
  }
  // mark 未指定（空）の表面では実 R も停止しない
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, big.interval=2.5)`), ["1234.5"]);
  assert.deepEqual(await rVal(`x <- formatC(1234.5, format="f", digits=6, big.interval=2.5)`), ["1234.500000"]);
  // 整数値の interval は従来どおり受理する
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, big.mark=" ", big.interval=3.0)`), ["1 234.5"]);
});

test("B87 N1: 文字・list の interval は二項演算エラー、論理はグループパターンで停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=" ", big.interval="3")`), BINOP);
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=" ", big.interval=list(3))`), BINOP);
  assert.equal(await rMsg(`x <- prettyNum(9.5, big.mark=" ", big.interval=list(3))`), BINOP);
  assert.equal(await rMsg(`x <- formatC(1234.5, format="f", digits=6, big.mark=" ", big.interval="x")`), BINOP);
  // 論理形：検査（interval+1）に一致する要素がある場合のみ停止
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=" ", big.interval=TRUE)`), "invalid regular expression '([0-9]{TRUE})\\B', reason 'Invalid contents of {}'");
  assert.deepEqual(await rVal(`x <- prettyNum(9.5, big.mark=" ", big.interval=TRUE)`), ["9.5"]);
  assert.equal(await rMsg(`x <- prettyNum(9.5, big.mark=" ", big.interval=FALSE)`), "invalid regular expression '([0-9]{FALSE})\\B', reason 'Invalid contents of {}'");
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, small.mark=" ", small.interval=TRUE)`), ["1.5"]);
  assert.equal(await rMsg(`x <- formatC(1.5, format="f", digits=2, small.mark=" ", small.interval=TRUE)`), "invalid regular expression '([0-9]{TRUE}\\B)', reason 'Invalid contents of {}'");
  assert.equal(await rMsg(`x <- formatC(1234.5, format="f", digits=6, big.mark=" ", big.interval=TRUE)`), "invalid regular expression '([0-9]{TRUE})\\B', reason 'Invalid contents of {}'");
  // 先行順：二項演算／検査パターンは big.mark の non-character より先、
  // グループパターンは後（実 R 実測）
  assert.equal(await rMsg(`x <- prettyNum(1234.5, big.mark=123, big.interval=2.5)`), regexTest("3.5"));
  assert.equal(await rMsg(`x <- formatC(1234.5, format="f", digits=6, big.mark=123, big.interval=TRUE)`), "non-character argument");
  // 巨大整数：interval+1 = 2559 が TRE の Out of memory 境界
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=3000)`), "invalid regular expression '[0-9]{3001,}', reason 'Out of memory'");
  assert.deepEqual(await rWarns(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=3000)`), [TRE_OOM]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=2000)`), ["1234568"]);
  // interval+1 が科学表記に描画される形は Invalid contents 側
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=99999999)`), regexTest("1e+08"));
});

test("B87 N1: 入力型による画定（文字入力の表面差と保持項目）", async () => {
  // prettyNum 文字入力でも、文字 interval と論理形は実 R どおり停止する
  assert.equal(await rMsg(`x <- prettyNum("1234567.8", big.mark=",", big.interval="3")`), BINOP);
  assert.equal(await rMsg(`x <- prettyNum("1234567.8", big.mark=",", big.interval=TRUE)`), "invalid regular expression '([0-9]{TRUE})\\B', reason 'Invalid contents of {}'");
  // prettyNum 文字入力の list 形は保持項目（UC-R-PMATCH-R30 系・
  // 両者停止の文言差）の従来経路が正本のため、本是正では上書きしない
  assert.equal(await rMsg(`x <- prettyNum("1234567.8", big.mark=",", big.interval=list(3))`), "数値に変換できない型です");
  // formatC の文字入力は区切り自体が適用されず、全形で値を返す
  assert.deepEqual(await rVal(`x <- formatC("1234567.8", big.mark=",", big.interval=list(3))`), ["1234567.8"]);
  assert.deepEqual(await rVal(`x <- formatC("1234567.8", big.mark=",", big.interval=2.5)`), ["1234567.8"]);
  // 数値入力の list 形は両表面とも二項演算エラー（誤受理の是正）
  assert.equal(await rMsg(`x <- formatC(1234567.8, big.mark=",", big.interval=list(3))`), BINOP);
  assert.equal(await rMsg(`x <- prettyNum(1234567.8, big.mark=",", big.interval=list(3))`), BINOP);
});

test("B87 N2: list 包み NA_character_ の委譲形は値を返し、非委譲形は従来どおり停止する", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, format="f", digits=4, big.mark=list(NA_character_), decimal.mark=list(","))`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, format="f", digits=4, big.mark=list(NA), decimal.mark=list(NA_character_))`), ["999NA5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, format="f", digits=4, big.mark=list(NA_character_), decimal.mark=list(NA))`), ["999NA5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, format="f", digits=4, big.mark=list(NA_character_), decimal.mark=list(NA_real_))`), ["999NA5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5678, format="f", digits=8, small.mark=list(NA_character_), decimal.mark=list(","))`), ["999,56780NA000"]);
  // 挿入が発生する形では後段の non-character で停止する（実 R 一致）
  assert.equal(await rMsg(`x <- formatC(1999.5, format="f", digits=6, big.mark=list(NA_character_), decimal.mark=list(","))`), "non-character argument");
  // 非委譲形は従来どおり missing 停止
  assert.equal(await rMsg(`x <- formatC(999.5, format="f", digits=4, big.mark=list(NA_character_))`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, format="f", digits=4, decimal.mark=list(NA_character_))`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, format="f", digits=4, big.mark=list(NA_character_), decimal.mark=list("."))`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, format="f", digits=4, decimal.mark=list(NA_character_), big.mark="")`), MISSING);
});

test("B87 N3: format='fg' の桁上がり丸めは 10 の冪へ置き換わる", async () => {
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="fg", digits=3)`), ["10000"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.4, format="fg", digits=3)`), ["10000"]);
  assert.deepEqual(await rVal(`x <- formatC(999500, format="fg", digits=3)`), ["1000000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.995, format="fg", digits=3)`), ["1000"]);
  assert.deepEqual(await rVal(`x <- formatC(99.9995, format="fg", digits=3)`), [" 100"]);
  assert.deepEqual(await rVal(`x <- formatC(0.099995, format="fg", digits=3)`), [" 0.1"]);
  assert.deepEqual(await rVal(`x <- formatC(-9995.5, format="fg", digits=3)`), ["-10000"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="fg", digits=3, big.mark=",")`), ["10,000"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="fg", digits=3, flag="#")`), ["10000."]);
  // 桁上がりしない形は従来どおり
  assert.deepEqual(await rVal(`x <- formatC(9994.9, format="fg", digits=3)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999449, format="fg", digits=3)`), ["999449"]);
  assert.deepEqual(await rVal(`x <- formatC(9995.5, format="fg", digits=4)`), [" 9996"]);
});

test("B87 N4: interval=0／負数の整形（表面別の画定）", async () => {
  // formatC の 0：末尾1桁＋2桁組（big は右から、small は左から）
  assert.deepEqual(await rVal(`x <- formatC(1234567, format="f", digits=7, big.mark=" ", big.interval=0)`), ["12 34 56 7.0000000"]);
  assert.deepEqual(await rVal(`x <- formatC(12345678, format="f", digits=8, big.mark=" ", big.interval=0)`), ["1 23 45 67 8.00000000"]);
  assert.deepEqual(await rVal(`x <- formatC(123, format="f", digits=3, big.mark=" ", big.interval=0)`), ["12 3.000"]);
  assert.deepEqual(await rVal(`x <- formatC(1.5678, format="f", digits=5, small.mark=" ", small.interval=0)`), ["1.5 67 80"]);
  // 負数：両表面とも間隔1相当
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, format="f", digits=8, big.mark=" ", big.interval=-1)`), ["1 2 3 4 5 6 7.50000000"]);
  assert.deepEqual(await rVal(`x <- formatC(1.5678, format="f", digits=5, small.mark=" ", small.interval=-1)`), ["1.5 6 7 8 0"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=-1)`), ["1 2 3 4 5 6 8"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5678, small.mark=" ", small.interval=-1)`), ["1.5 6 7 8"]);
  // prettyNum の 0 は従来どおり（全桁区切りで実 R と一致）
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.mark=" ", big.interval=0)`), ["1 2 3 4 5 6 8"]);
});
