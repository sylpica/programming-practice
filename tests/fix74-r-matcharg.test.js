// 修正バッチ74・R-MATCHARG レーン回帰テスト（第30試行監査の是正）
// 対象:
// - R-MATCHARG-R31-01（P3）: prettyNum の marks の list 形が使用経路に
//   よらず一律停止していた。実 R 4.3.3 実測では big.mark=list は
//   桁区切りが発生する形でのみ "non-character argument"、small.mark=
//   list は文字列化して実際に使われる（small.interval=1 で
//   "12345.6 8"）。list()／単一 NA は "missing value where TRUE/FALSE
//   needed"、要素2個以上は "'length = N' in coercion to 'logical(1)'"。
// - R-MATCHARG-R31-02（P3）: 空ベクトルの .ctype 伝播がバッチ73の
//   7経路以外（head／tail／as.vector／unname／toupper／tolower／
//   paste・paste0／rep_len／trimws／chartr／substr／diff）で未固定
//   だった。実 R は全形で型を保持する。
// - R-MATCHARG-R31-03（P3）: formatC(NA_real_) 単体が "unsupported
//   type" で虚偽停止していた（実 R は "NA"、format='f', digits=2
//   では " NA"）。全 NA 入力を数値経路で処理し、marks 長さ0の
//   検証（バッチ73 UC 部分是正）が NA 形でも先行するようにした。
//   論理値そのもの（TRUE）は従来どおり "unsupported type"。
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

/* ================= R31-01: prettyNum marks の list 形 ================= */

test("R31-01: prettyNum の big.mark=list は桁区切り発生形でのみ停止する", async () => {
  // 区切りが発生しない形（実 R も素通りして値を返す）。
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=list(','))`), ["999"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=list(123))`), ["999"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=list(character(0)))`), ["999"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=list(c(',', ';')))`), ["999"]);
  // 区切りが発生する形（実 R も "non-character argument"）。
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=list(','))`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=list(','))`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=list(123))`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(999, big.mark=list(','), big.interval=1)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(99, big.mark=list(','), big.interval=1)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=list(character(0)))`), "non-character argument");
  // スカラ形・文字列形は不変（対照・バッチ73到達）。
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=123)`), "non-character argument");
  assert.deepEqual(await rVal(`x <- prettyNum(12345.6, big.mark=',')`), ["12,345.6"]);
});

test("R31-01: prettyNum の small.mark=list は受理され実際に使われる", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(12345.6, small.mark=list(' '))`), ["12345.6"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=list(' '))`), ["12345.68"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=list(' '), small.interval=2)`), ["12345.68"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=list(' '), small.interval=1)`), ["12345.6 8"]);
  assert.deepEqual(await rVal(`x <- prettyNum("12345.678901234", small.mark=list(' '), small.interval=2)`), ["12345.67 89 01 23 4"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=list(123))`), ["12345.68"]);
  // 注: small.mark=123, small.interval=1 の実 R 値は "12345.612311232
  // 12331238"（C 実装が挿入済み mark を再走査するアーティファクト）
  // で、スカラ形でもアプリと乖離する既存表面のため対象外。
});

test("R31-01: prettyNum marks の list 形の長さ・NA 規律は実 R どおり", async () => {
  assert.equal(await rMsg(`x <- prettyNum(999, big.mark=list())`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(12345.678901, small.mark=list())`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(999, big.mark=list(NA_character_))`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(999, small.mark=list(NA_character_))`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(999, big.mark=list(',', ';'))`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(12345.678901, small.mark=list(' ', ';'), small.interval=1)`), "'length = 2' in coercion to 'logical(1)'");
  // decimal.mark の list 形は従来どおり無効（実 R でも同文言）。
  assert.equal(await rMsg(`x <- prettyNum(12345.6, decimal.mark=list('.'))`), "invalid 'decimal.mark' argument");
  // formatC 表面は従来どおり使用経路どおり（対照・乖離は prettyNum に限局）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(','), format='f', digits=2)`), ["999.50"]);
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=list(','), format='f', digits=2)`), "non-character argument");
  assert.deepEqual(await rVal(`x <- formatC(12345.678901, small.mark=list(' '), format='f', digits=8)`), ["12345.67890 100"]);
});

/* ================= R31-02: 空ベクトルの .ctype 伝播（一般形） ================= */

test("R31-02: head／tail／as.vector／unname の空結果が型を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(head(character(0), 3))`), "character");
  assert.equal(await rVal(`x <- typeof(tail(character(0), 3))`), "character");
  assert.equal(await rVal(`x <- typeof(head("a", 0))`), "character");
  assert.equal(await rVal(`x <- typeof(tail("a", 0))`), "character");
  assert.equal(await rVal(`x <- typeof(head(logical(0), 2))`), "logical");
  assert.equal(await rVal(`x <- typeof(as.vector(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(as.vector(logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(as.vector(numeric(0), mode="character"))`), "character");
  assert.equal(await rVal(`x <- typeof(unname(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(unname(logical(0)))`), "logical");
  // 伝播の連鎖（head で保持されれば是正済み経路でも回復する）。
  assert.equal(await rVal(`x <- typeof(rev(head(character(0), 1)))`), "character");
  assert.equal(await rVal(`x <- typeof(sort(head(character(0), 1)))`), "character");
  // 対照: 数値の空結果は既定解釈の double のまま。
  assert.equal(await rVal(`x <- typeof(head(1:3, 0))`), "double");
  assert.equal(await rVal(`x <- typeof(head(numeric(0), 2))`), "double");
});

test("R31-02: 文字関数の空結果が character 型を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(toupper(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(tolower(logical(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(toupper(logical(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(paste(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(paste0(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(paste0(logical(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(trimws(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(chartr("a", "b", character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(substr(character(0), 1, 2))`), "character");
  assert.equal(await rVal(`x <- typeof(substr(logical(0), 1, 2))`), "character");
});

test("R31-02: rep_len／diff の空結果が型を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(rep_len(character(0), 0))`), "character");
  assert.equal(await rVal(`x <- typeof(rep_len("a", 0))`), "character");
  assert.equal(await rVal(`x <- typeof(rep_len(logical(0), 0))`), "logical");
  assert.equal(await rVal(`x <- typeof(rep_len(complex(0), 0))`), "complex");
  assert.equal(await rVal(`x <- typeof(diff(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(diff(logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(diff(numeric(0)))`), "double");
  assert.equal(await rVal(`x <- typeof(diff(complex(0)))`), "complex");
});

/* ================= R31-03: formatC の単体 NA ================= */

test("R31-03: formatC の全 NA 入力は数値経路で \"NA\" を返す", async () => {
  assert.deepEqual(await rVal(`x <- formatC(NA_real_)`), ["NA"]);
  assert.deepEqual(await rVal(`x <- formatC(NA_real_, format='f', digits=2)`), [" NA"]);
  assert.deepEqual(await rVal(`x <- formatC(NA_real_, format='e', digits=2)`), [" NA"]);
  assert.deepEqual(await rVal(`x <- formatC(NA_real_, format='d')`), ["NA"]);
  assert.deepEqual(await rVal(`x <- formatC(NA_real_, width=5)`), ["   NA"]);
  assert.deepEqual(await rVal(`x <- formatC(c(NA_real_, NA_real_))`), ["NA", "NA"]);
  // ベクトル形は従来どおり（対照）。
  assert.deepEqual(await rVal(`x <- formatC(c(1.5, NA_real_), format='f', digits=2)`), ["1.50", " NA"]);
  // marks 長さ0の検証は NA 形でも先行する（バッチ73部分是正の派生形）。
  assert.equal(await rMsg(`x <- formatC(NA_real_, big.mark=character(0), format='f', digits=2)`), "missing value where TRUE/FALSE needed");
  // 論理値そのものは従来どおり停止（対照・既存ピン）。
  assert.equal(await rMsg(`x <- formatC(TRUE, format='f')`), "unsupported type");
  assert.equal(await rMsg(`x <- formatC(c(TRUE, NA))`), "unsupported type");
});
