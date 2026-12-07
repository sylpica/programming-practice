// 修正バッチ83・クラスタB／R-MATCHARG レーン回帰テスト
// 集中ラウンド F8 で確定した欠陥4件（全 P3）の固定確認：
//   F8-RM-01：スカラ長さ0／NULL の decimal.mark で委譲条件のうち
//     big.mark の非空文字列指定だけが機能し、drop0trailing 真値・
//     small.mark 指定が漏れて虚偽停止していた。
//   F8-RM-02：NULL marks が未指定と同一視され虚偽素通りしていた
//     （prettyNum の decimal.mark=NULL の invalid 停止を含む）。
//   F8-RM-03：非文字列／list 形の他 mark が委譲条件として効かず
//     虚偽停止していた（RG-1193 の是正が文字列リテラル形のみ
//     だった残余）。委譲条件は全形（変数経由・list 形・NULL・
//     長さ0）へ一貫させ、併存形（複数 mark の組合せ）でも確認する。
//   F8-RM-04：big/small.interval 長さ0 が使用経路で素通りしていた。
// 期待値は全て実 R 4.3.3（実体バイナリ直接実行）で本バッチで
// 再実測したもの（アプリ82件＋併存形51件を突合）。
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
const INVALID_DEC = "invalid 'decimal.mark' argument";
const NONNUM = "non-numeric argument to binary operator";
const RE_BIG = "invalid regular expression '([0-9]{})\\B', reason 'Invalid contents of {}'";
const RE_SMALL = "invalid regular expression '([0-9]{}\\B)', reason 'Invalid contents of {}'";

/* ===== F8-RM-01：スカラ長さ0／NULL の decimal.mark の委譲条件 ===== */

test("RM-01 formatC: decimal.mark スカラ長さ0 は drop0trailing 真値／small.mark 指定でも委譲される", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), small.mark=" ", format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=numeric(0), format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=logical(0), small.mark=" ", format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`v <- character(0); x <- formatC(999.5, decimal.mark=v, format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), format="g", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), small.mark=" ", format="f", drop0trailing=TRUE)`), ["9995"]);
  // 従来から一致していた big.mark 指定形・list() 形は不変。
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), big.mark=",", format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), small.mark=" ", big.mark=",", format="f")`), ["9995000"]);
  // 非委譲形は従来どおり missing 停止。
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), format="f")`), MISSING);
});

test("RM-01 formatC: decimal.mark=NULL は長さ0と同型（委譲形は \"\" 連結、非委譲形は missing）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NULL, format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NULL, small.mark=" ", format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NULL, big.mark=",", format="f")`), ["9995000"]);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=NULL, format="f")`), MISSING);
  // 併存形：big.mark 長さ0 との組合せは drop0trailing が委譲する。
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NULL, big.mark=character(0), format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=NULL, big.mark=character(0), format="f")`), MISSING);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), big.mark=NULL, format="f", drop0trailing=TRUE)`), ["9995"]);
});

/* ===== F8-RM-02：NULL marks の虚偽素通り ===== */

test("RM-02 formatC: big.mark／small.mark=NULL は長さ0と同型に扱われる", async () => {
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NULL, format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, small.mark=NULL, format="f")`), MISSING);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NULL, format="f", drop0trailing=TRUE)`), ["999.5"]);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=NULL, drop0trailing=TRUE, format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(1234.567891, small.mark=NULL, big.mark=",", format="f", digits=6)`), MISSING);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NULL, decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=NULL, decimal.mark=",", format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=NULL, format="f", drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NULL, small.mark=" ", format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=NULL, big.mark=",", format="f")`), ["999.5000"]);
  // 併存形：NULL 同士は互いに委譲条件にならない。
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=NULL, big.mark=NULL, format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=NULL, small.mark=NULL, format="f")`), MISSING);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NULL, big.mark=NULL, format="f", drop0trailing=TRUE)`), ["9995"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=NULL, small.mark=NULL, format="f", drop0trailing=TRUE)`), ["999.5"]);
});

test("RM-02 prettyNum: NULL marks は長さ0と同型、decimal.mark=NULL は invalid で停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(999.5, decimal.mark=NULL)`), INVALID_DEC);
  assert.equal(await rMsg(`x <- prettyNum(999.5, decimal.mark=NULL, big.mark=",")`), INVALID_DEC);
  assert.equal(await rMsg(`x <- prettyNum(999.5, small.mark=NULL, decimal.mark=NULL)`), INVALID_DEC);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=NULL)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, small.mark=NULL)`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=NULL)`), MISSING);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=NULL, drop0trailing=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, small.mark=NULL, big.mark=",")`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=NULL, small.mark=" ")`), ["999.5"]);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=NULL, decimal.mark=",")`), MISSING);
  // prettyNum の非対称は維持：decimal.mark の指定は big／small の
  // 委譲条件にならない（長さ0・list 形でも invalid が先行する）。
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=character(0), decimal.mark=",")`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=NULL, decimal.mark=list(","))`), INVALID_DEC);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=character(0), decimal.mark=list(","))`), INVALID_DEC);
});

/* ===== F8-RM-03：非文字列／list 形の他 mark が委譲条件として効く ===== */

test("RM-03 formatC: decimal.mark 長さ0 の委譲条件は他 mark の全形で効く", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), big.mark=TRUE, format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), big.mark=123, format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), small.mark=TRUE, format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), small.mark=123, format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), big.mark=list(","), format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), small.mark=list(","), format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`w <- 123; x <- formatC(999.5, decimal.mark=character(0), big.mark=w, format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`w <- list(","); x <- formatC(999.5, decimal.mark=character(0), big.mark=w, format="f")`), ["9995000"]);
  // decimal.mark=list() 形との組合せ（RG-1193 の残余）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=list(","), format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), big.mark=TRUE, format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), small.mark=list(","), format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=list(), small.mark=123, format="f")`), ["9995000"]);
  // decimal.mark=NULL との組合せも同型。
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NULL, big.mark=TRUE, format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=NULL, small.mark=list(","), format="f")`), ["9995000"]);
});

test("RM-03 formatC: big／small 長さ0 の委譲条件も他 mark の全形で効く（decimal.mark の非 \".\" 指定を含む）", async () => {
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), decimal.mark=TRUE, format="f")`), ["999TRUE5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), decimal.mark=123, format="f")`), ["9991235000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), decimal.mark="", format="f")`), ["9995000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), small.mark=TRUE, format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=character(0), big.mark=TRUE, format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=list(), decimal.mark=list(","), format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), decimal.mark=list(","), format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=character(0), decimal.mark=list(","), format="f")`), ["999,5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.mark=character(0), small.mark=list(","), format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.mark=character(0), big.mark=list(","), format="f")`), ["999.5000"]);
});

test("RM-03 境界の不変：NA・空文字列・長さ0同士・decimal.mark=\".\" は委譲条件にならない", async () => {
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), big.mark=NA_character_, format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), big.mark=NA, format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), big.mark="", format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), small.mark="", format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=character(0), decimal.mark=".", format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), big.mark=character(0), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=character(0), small.mark=character(0), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), small.mark=character(0), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=list(), big.mark=character(0), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), big.mark=logical(0), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, decimal.mark=character(0), big.mark=list(NA_character_), format="f")`), MISSING);
  assert.equal(await rMsg(`x <- formatC(999.5, small.mark=character(0), big.mark=NA_character_, format="f")`), MISSING);
  // drop0trailing があれば NA mark 併用でも委譲される（実測一致）。
  assert.deepEqual(await rVal(`x <- formatC(999.5, decimal.mark=character(0), big.mark=NA_character_, format="f", drop0trailing=TRUE)`), ["9995"]);
  // 長さ>1 の併存形は従来どおり coercion 停止。
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=character(0), decimal.mark=c(".",","), format="f")`), "'length = 2' in coercion to 'logical(1)'");
});

test("RM-03 prettyNum: big／small 長さ0 の委譲条件も他 mark の全形で効く", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), small.mark=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=character(0), small.mark=list(","))`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, small.mark=character(0), big.mark=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=NULL, small.mark=TRUE)`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, small.mark=NULL, big.mark=list(","))`), ["999.5"]);
  assert.deepEqual(await rVal(`x <- prettyNum(999.5, big.mark=NULL, small.mark=list(","))`), ["999.5"]);
  // 委譲されても挿入発生形は missing 停止（prettyNum 表面）。
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=character(0), small.mark=" ")`), MISSING);
  // 空文字列の他 mark は委譲条件にならない。
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=character(0), small.mark="")`), MISSING);
  assert.equal(await rMsg(`x <- prettyNum(999.5, small.mark=character(0), big.mark="")`), MISSING);
});

/* ===== F8-RM-04：interval 長さ0 の使用経路での虚偽素通り ===== */

test("RM-04 formatC: big.interval／small.interval 長さ0 は mark 使用経路で実 R どおり停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=",", big.interval=numeric(0), format="f")`), RE_BIG);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=",", big.interval=character(0), format="f")`), NONNUM);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=",", big.interval=NULL, format="f")`), RE_BIG);
  assert.equal(await rMsg(`x <- formatC(1234567.5, big.mark=",", big.interval=list(), format="f")`), NONNUM);
  assert.equal(await rMsg(`v <- numeric(0); x <- formatC(1234567.5, big.mark=",", big.interval=v, format="f")`), RE_BIG);
  assert.equal(await rMsg(`x <- formatC(1234.567891, small.mark=" ", small.interval=numeric(0), format="f", digits=6)`), RE_SMALL);
  assert.equal(await rMsg(`x <- formatC(1234.567891, small.mark=" ", small.interval=character(0), format="f", digits=6)`), NONNUM);
  // 挿入が発生しない形（999.5）でもパターン構築時点で停止する。
  assert.equal(await rMsg(`x <- formatC(999.5, big.mark=",", big.interval=numeric(0), format="f")`), RE_BIG);
  assert.equal(await rMsg(`x <- formatC(999.5, small.mark=" ", small.interval=numeric(0), format="f")`), RE_SMALL);
  // 未使用経路（mark 未指定）は従来どおり値を返す。
  assert.deepEqual(await rVal(`x <- formatC(999.5, big.interval=numeric(0), format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(999.5, small.interval=numeric(0), format="f")`), ["999.5000"]);
  assert.deepEqual(await rVal(`x <- formatC(1234567.5, big.interval=numeric(0), decimal.mark=",", format="f")`), ["1234567,5000"]);
});

test("RM-04 prettyNum: interval 長さ0 は mark 使用経路で実 R どおり停止する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=",", big.interval=numeric(0))`), RE_BIG);
  assert.equal(await rMsg(`x <- prettyNum(1234567.5, big.mark=",", big.interval=character(0))`), NONNUM);
  assert.equal(await rMsg(`x <- prettyNum(1234.567891, small.mark=" ", small.interval=numeric(0))`), RE_SMALL);
  assert.equal(await rMsg(`x <- prettyNum(1234.567891, small.mark=" ", small.interval=character(0))`), NONNUM);
  assert.equal(await rMsg(`x <- prettyNum("1234.5", big.mark=",", big.interval=numeric(0))`), RE_BIG);
  assert.equal(await rMsg(`x <- prettyNum(999.5, big.mark=",", big.interval=numeric(0))`), RE_BIG);
  // 未使用経路は値を返す。
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.5, big.interval=numeric(0))`), ["1234568"]);
});
