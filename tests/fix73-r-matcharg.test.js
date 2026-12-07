// 修正バッチ73・R-MATCHARG レーン回帰テスト（第29試行監査の是正）
// 対象:
// - R-MATCHARG-R30-01（P3）: prettyNum／formatC の big.mark に数値・
//   論理値を渡すとアプリが文字列化して捏造値を返していた（実 R は
//   停止）。バッチ72の list 形是正がスカラ非文字列形に届いていな
//   かった一般形残存。実 R 4.3.3 の実測で確定した規則は「桁区切り
//   が実際に発生する形でのみ "non-character argument" で停止」
//   （prettyNum(999, big.mark=123) は "999"、1000 は停止、
//   big.interval=10 では 12345.6 でも素通り）。prettyNum の
//   decimal.mark は数値経路では常に "invalid 'decimal.mark'
//   argument" で停止し、文字経路では実 R も文字列化して受理する。
//   formatC の decimal.mark／small.mark の非文字列形は実 R も
//   文字列化して使うため対象外（対照で固定）。
// - R-MATCHARG-R30-02（P3）: 空ベクトルの型保持（.ctype）が
//   コンストラクタ直返し形のみで、c() 結合・append・rep・添字・
//   sort・rev・unique の一般形で typeof が "double" に戻っていた。
//   型は実 R の型強制階層（logical < double < complex <
//   character）の昇格先に従う。
// - UC-R-MATCHARG-R30-01 の部分是正（統括裁定で欠陥化）: formatC
//   の marks（big.mark／small.mark／decimal.mark）が長さ0または
//   NA の場合、数値経路では実 R どおり "missing value where
//   TRUE/FALSE needed" で停止させる。経路の切り分け条件は
//   formatCHandler の数値整形ブロックへ到達したこと自体
//   （mode='character'／文字入力／format='s' は実 R も値を返す
//   ため素通し、論理型入力は "unsupported type" が先行）。
//   証跡の28形（cases30b/c）を実 R 4.3.3 で再確認済み。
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

/* ================= R: ハーネス ================= */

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

/* ================= R30-01: prettyNum の非文字列 marks ================= */

test("R30-01: prettyNum の big.mark 非文字列スカラは区切り発生形でのみ停止する", async () => {
  // 区切りが発生する形（実 R は "non-character argument" で停止）。
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=123)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=TRUE)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=12.5)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(1000, big.mark=123)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(-12345.6, big.mark=123)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(c(999, 1000), big.mark=123)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum("12345.6", big.mark=123)`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum("123456", big.mark=123, big.interval=5)`), "non-character argument");
  // 区切りが発生しない形（実 R も素通りして値を返す）。
  assert.deepEqual(await rVal(`x <- prettyNum(999, big.mark=123)`), ["999"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, big.mark=123)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0, big.mark=123)`), ["0"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5, big.mark=TRUE)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum("1.5", big.mark=123)`), ["1.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.6, big.mark=123, big.interval=10)`), ["12345.6"]);
  // 文字列の mark は従来どおり挿入される（対照）。
  assert.deepEqual(await rVal(`x <- prettyNum(12345.6, big.mark=',')`), ["12,345.6"]);
});

test("R30-01: prettyNum の decimal.mark 非文字列スカラは数値経路でのみ停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1.234, decimal.mark=123)`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(1.234, decimal.mark=TRUE)`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(12345, decimal.mark=123)`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(0, decimal.mark=123)`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(c(1.5, 2.5), decimal.mark=123)`), "invalid 'decimal.mark' argument");
  // 文字経路では実 R も文字列化して受理する（対照）。
  assert.deepEqual(await rVal(`x <- prettyNum("12345", decimal.mark=123)`), ["12345"]);
  assert.deepEqual(await rVal(`x <- prettyNum("12345.6", decimal.mark=123, input.d.mark=".")`), ["123451236"]);
  // small.mark の非文字列形は実 R も文字列化して使う（対象外・対照）。
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678901, small.mark=123)`), ["12345.68"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.23456789, small.mark=TRUE, small.interval=2)`), ["1.23TRUE45TRUE68"]);
});

/* ================= R30-01: formatC の非文字列 marks ================= */

test("R30-01: formatC の big.mark 非文字列形は区切り発生形でのみ停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=123, format='f', digits=2)`), "non-character argument");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=TRUE, format='f', digits=2)`), "non-character argument");
  assert.equal(await rMsg(`x <- formatC(1000.5, big.mark=123, format='f', digits=2)`), "non-character argument");
  assert.equal(await rMsg(`x <- formatC(12345, big.mark=123, format='d')`), "non-character argument");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=123, format='g', digits=6)`), "non-character argument");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=list(','), format='f', digits=2)`), "non-character argument");
  // 区切りが発生しない形（実 R も素通り）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=123, format='f', digits=2)`), ["999.50"]);
  assert.deepEqual(await rVal(`x <- formatC(1.5, big.mark=123, format='f', digits=2)`), ["1.50"]);
  assert.deepEqual(await rVal(`x <- formatC(999, big.mark=123, format='d')`), ["999"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.6, big.mark=123, digits=2)`), ["1.2e+04"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.6, big.mark=123, format='e', digits=2)`), ["1.23e+04"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.6, big.mark=123, format='f', digits=2, big.interval=10)`), ["12345.60"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(','), format='f', digits=2)`), ["999.50"]);
  // decimal.mark／small.mark の非文字列形は実 R も文字列化して使う（対照）。
  assert.deepEqual(await rVal(`x <- formatC(1.234, decimal.mark=123, format='f', digits=2)`), ["112323"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.6, small.mark=123, format='f', digits=6)`), ["12345.600001230"]);
});

/* ================= UC 部分是正: formatC marks 長さ0／NA ================= */

test("UC-R30-01: formatC の marks 長さ0／NA は数値経路で停止し、文字経路は素通しする", async () => {
  // 数値経路（実 R は全形 "missing value where TRUE/FALSE needed"）。
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=character(0), digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(1.5, big.mark=character(0), digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(0, big.mark=character(0), digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=character(0), format='f', digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=character(0), format='e', digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=character(0), format='d')`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345, big.mark=character(0), mode='integer')`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.6, small.mark=character(0), digits=6)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.678901, small.mark=character(0), digits=8)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(1.234, decimal.mark=character(0), digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=character(0), width=12, digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=NA_character_, digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=NA, digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(1.234, decimal.mark=NA_character_, digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(12345.6, small.mark=NA_character_, digits=6)`), "missing value where TRUE/FALSE needed");
  // 文字経路（実 R も値を返す・素通し）。
  assert.deepEqual(await rVal(`x <- formatC(12345.6, big.mark=character(0), mode='character', digits=2)`), ["12345.6"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.6, decimal.mark=character(0), mode='character', digits=2)`), ["12345.6"]);
  assert.deepEqual(await rVal(`x <- formatC('abc', big.mark=character(0))`), ["abc"]);
  assert.deepEqual(await rVal(`x <- formatC(12345.6, big.mark=character(0), format='s')`), ["12345.6"]);
  // prettyNum 単独は従来どおり全形停止で一致（対照・バッチ72到達）。
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=character(0))`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(1.234, decimal.mark=character(0))`), "invalid 'decimal.mark' argument");
});

/* ================= R30-02: 空ベクトルの型保持 ================= */

test("R30-02: c() 結合の空結果が型強制の昇格先を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(c(character(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(c(logical(0), logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(c(numeric(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(c(character(0), numeric(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(c(logical(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(c(complex(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(c(logical(0), numeric(0)))`), "double");
  assert.equal(await rVal(`x <- typeof(c(numeric(0), numeric(0)))`), "double");
  // 非空要素が型を決める形は不変（対照）。
  assert.equal(await rVal(`x <- typeof(c(character(0), 'a'))`), "character");
  // 連動する判定も実 R と一致する。
  assert.equal(await rVal(`x <- class(c(character(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- is.character(c(numeric(0), character(0)))`), true);
});

test("R30-02: append／rep／添字／sort／rev／unique の空結果が型を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(append(character(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(append(numeric(0), character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(append(logical(0), numeric(0)))`), "double");
  assert.equal(await rVal(`x <- typeof(rep(character(0), 0))`), "character");
  assert.equal(await rVal(`x <- typeof(rep("a", 0))`), "character");
  assert.equal(await rVal(`x <- typeof(rep(TRUE, 0))`), "logical");
  assert.equal(await rVal(`x <- typeof(rep(numeric(0), 3))`), "double");
  assert.equal(await rVal(`x <- typeof(character(0)[0])`), "character");
  assert.equal(await rVal(`x <- typeof(c("a")[0])`), "character");
  assert.equal(await rVal(`x <- typeof(sort(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(sort(logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(rev(logical(0)))`), "logical");
  assert.equal(await rVal(`x <- typeof(rev(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(unique(character(0)))`), "character");
  assert.equal(await rVal(`x <- typeof(unique(logical(0)))`), "logical");
  // コンストラクタ直返し形・変換形は不変（対照・バッチ72到達）。
  assert.equal(await rVal(`x <- typeof(character(0))`), "character");
  assert.equal(await rVal(`x <- typeof(as.character(numeric(0)))`), "character");
  // 保持ピン（変更しない）。
  assert.equal(await rVal(`x <- typeof(integer(0))`), "double");
  assert.equal(await rVal(`x <- typeof(NA_character_)`), "logical");
});
