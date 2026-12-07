// 修正バッチ74・R-PMATCH レーン回帰テスト（第31試行監査の再裁定）
// 対象（全て実 R 4.3.3 実測で期待値を確定）:
// - R-PMATCH-R31-01（P3）: round／signif がベクトル digits を先頭
//   要素で黙って切り捨てていた。実 R の Math2 群は x と digits の
//   長い方へ両者を再利用し、名前は長い方の引数から取る。数値・
//   複素数の両パスで是正。digits の長さ0は複素数パスでも実 R の
//   "invalid second argument of length 0" で停止する。
// - R-PMATCH-R31-02（P3）: 複素数 signif／prettyNum が成分ごとに
//   独立した精度で整形していた。実 R は signif が complex.c の
//   z_prec_r（合同精度）、prettyNum が formatComplex＋
//   EncodeComplex（z_prec_r で丸めた値から統計を取り、元の値を
//   その桁数で描く）。両者を実 R の規則で再現する。
// - R-PMATCH-R31-03（P3）: 型付き複素数の NA 要素が prettyNum の
//   width で単体幅（width）に詰められていた。実 R の複素
//   フィールド幅は 2*width+2（上限 999）。素の NA_complex_ は
//   評価時点で型なし NA センチネルになるため対象外（保持）。
// - R-PMATCH-R31-04（P3）: substr／substring の start／stop が
//   入れ子 list で停止していた。実 R は as.integer の
//   coerceVectorList 規則（要素が list 自身・長さ0ベクトルなら
//   NA、長さ2以上の要素・NULL 要素は停止）で強制する。
//   併せて list(c(1,2)) と data.frame(a=1:2) は実 R どおり停止へ
//   変わる（バッチ73の平坦化受理からの変更。実 R も停止）。
// 保持: prettyNum(NA_complex_, width) の素のリテラル形（型なし
// NA のためエンジン全体の型付き NA 化が必要）、round の
// digits=numeric(0) の文言差（数値パスは従来文言で停止）。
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
const isNAEl = (el) => el !== null && typeof el === "object" && el.kind === "NA";

/* ================= R31-01: ベクトル digits の再利用 ================= */

test("R31-01: round/signif が digits を要素ごとに再利用する（数値）", async () => {
  assert.deepEqual(await rVal(`x <- round(1.234, digits=c(2,1))`), [1.23, 1.2]);
  assert.deepEqual(await rVal(`x <- signif(1.234, digits=c(2,1))`), [1.2, 1]);
  // x の方が短ければ x も再利用される（結果長は長い方）。
  assert.deepEqual(await rVal(`x <- round(c(1.234,5.678), digits=c(2,1,0))`), [1.23, 5.7, 1]);
  // NA の digits はその要素だけ NA。
  const withNa = await rVal(`x <- round(1.234, digits=c(2,NA))`);
  assert.equal(withNa[0], 1.23);
  assert.ok(isNAEl(withNa[1]));
  // 長さ0の x は digits が長くても長さ0のまま。
  assert.equal(await rVal(`x <- length(round(numeric(0), digits=c(1,2)))`), 0);
  // 対照: スカラー digits・同長は従来どおり。
  assert.deepEqual(await rVal(`x <- round(1.234, digits=2)`), [1.23]);
  assert.deepEqual(await rVal(`x <- round(c(1.234, 5.678), digits=2)`), [1.23, 5.68]);
});

test("R31-01: 結果の名前は長い方の引数から取る", async () => {
  assert.deepEqual(await rVal(`x <- names(round(1.234, digits=c(x=2,y=1)))`), ["x", "y"]);
  // digits が長くて無名なら x の名前は落ちる（実 R 実測で NULL）。
  assert.equal(await rVal(`x <- is.null(names(signif(c(a=1.234), digits=c(2,1))))`), true);
  assert.equal(await rVal(`x <- is.null(names(round(c(a=1.234, b=5.678), digits=c(2,1,0))))`), true);
  // x が長い／同長では x の名前。
  assert.deepEqual(await rVal(`x <- names(round(c(a=1.234, b=5.678), digits=2))`), ["a", "b"]);
  assert.deepEqual(await rVal(`x <- names(round(c(a=1.234), digits=c(z=2)))`), ["a"]);
});

test("R31-01: round/signif が digits を要素ごとに再利用する（複素数）", async () => {
  const rd = await rVal(`x <- round(1.234+2i, digits=c(2,1))`);
  assert.equal(rd.length, 2);
  assert.deepEqual([rd[0].re, rd[0].im, rd[1].re, rd[1].im], [1.23, 2, 1.2, 2]);
  const sg = await rVal(`x <- signif(1.234+2i, digits=c(2,1))`);
  assert.equal(sg.length, 2);
  assert.deepEqual([sg[0].re, sg[0].im, sg[1].re, sg[1].im], [1.2, 2, 1, 2]);
  const withNa = await rVal(`x <- round(1.234+5.678i, digits=c(2,NA))`);
  assert.equal(withNa[0].re, 1.23);
  assert.ok(isNAEl(withNa[1]));
  assert.equal(await rVal(`x <- length(round(complex(0), digits=c(1,2)))`), 0);
  // digits の長さ0は複素数パスでも実 R の文言で停止する。
  assert.equal(await rMsg(`x <- round(1+1i, digits=numeric(0))`), "invalid second argument of length 0");
  assert.equal(await rMsg(`x <- signif(1+1i, digits=numeric(0))`), "invalid second argument of length 0");
});

/* ================= R31-02: 複素数 signif の合同精度 ================= */

test("R31-02: signif が z_prec_r の合同精度で丸める", async () => {
  const parts = async (code) => {
    const v = await rVal(code);
    return [v[0].re, v[0].im];
  };
  // 大きい方の成分の桁に合わせ、小さい成分は同じ小数位で丸まる。
  assert.deepEqual(await parts(`x <- signif(1234.5+0.001234i, digits=2)`), [1200, 0]);
  assert.deepEqual(await parts(`x <- signif(0.001234+0.05678i, digits=2)`), [0.001, 0.057]);
  assert.deepEqual(await parts(`x <- signif(999.9+9.99i, digits=2)`), [1000, 10]);
  assert.deepEqual(await parts(`x <- signif(0.15+0.05i, digits=1)`), [0.1, 0]);
  assert.deepEqual(await parts(`x <- signif(12345+6789i, digits=3)`), [12300, 6800]);
  // 小数の digits は floor(digits+0.5)（切り捨てではない）。
  assert.deepEqual(await parts(`x <- signif(1.234+5.678i, digits=2.5)`), [1.23, 5.68]);
  // 非有限の digits: NA／-Inf は両成分 0、+Inf は無変換。
  assert.deepEqual(await parts(`x <- signif(1+1i, digits=NA)`), [0, 0]);
  assert.deepEqual(await parts(`x <- signif(1+1i, digits=-Inf)`), [0, 0]);
  assert.deepEqual(await parts(`x <- signif(1+1i, digits=Inf)`), [1, 1]);
  // digits が 22 を超えると無変換、0 以下は 1 桁として扱う。
  assert.deepEqual(await parts(`x <- signif(1.234+5.678i, digits=25)`), [1.234, 5.678]);
  assert.deepEqual(await parts(`x <- signif(1.234+5.678i, digits=0)`), [1, 6]);
  // ベクトル digits との併用: 要素ごとに z_prec_r。
  const mixed = await rVal(`x <- signif(1+1i, digits=c(2, NA))`);
  assert.deepEqual([mixed[0].re, mixed[0].im, mixed[1].re, mixed[1].im], [1, 1, 0, 0]);
});

/* ================= R31-02: prettyNum の formatComplex ================= */

test("R31-02: prettyNum が formatComplex の合同精度で整形する", async () => {
  // 統計は z_prec_r で丸めた値から取り、描画は元の値をその桁数で。
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5+0.001234i, digits=2)`), ["1234+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5-0.001234i, digits=2)`), ["1234+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(-0.001234-1234.5i, digits=2)`), ["0-1234i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.001234+0.05678i, digits=2)`), ["0.001+0.057i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(100+0.001i, digits=2)`), ["100+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.15+0.05i, digits=1)`), ["0.1+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1e-5+1e5i, digits=3)`), ["0+100000i"]);
  // 虚部の幅は丸めた虚部（100）の桁数から決まる。
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5+56.78i, digits=2)`), ["1234+ 57i"]);
  // 実部の幅も丸めた値（100000）の桁数から決まる。
  assert.deepEqual(await rVal(`x <- prettyNum(99999+0.001i, digits=2)`), [" 99999+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(99999+0.001i, digits=2, trim=TRUE)`), ["99999+0i"]);
  // 科学記法は両成分とも（scipen の分岐）。
  assert.deepEqual(await rVal(`x <- prettyNum(1.234e15+1i, digits=2)`), ["1.2e+15+0e+00i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5e15+1i, digits=1)`), ["2e+15+0e+00i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(123456+0.000123456i, digits=4, scientific=-5)`), ["1.235e+05+0e+00i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(123456+0.000123456i, digits=4, scientific=2)`), ["123456+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.234e-8+5.678e-8i, digits=2, scientific=FALSE)`), ["0.000000012+0.000000057i"]);
  // 非有限成分。
  assert.deepEqual(await rVal(`x <- prettyNum(Inf+1i, digits=2)`), ["Inf+1i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(complex(real=NaN, imaginary=1), digits=2)`), ["NaN+1i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(complex(real=1, imaginary=NaN), digits=2)`), ["1+NaNi"]);
});

test("R31-02: prettyNum 複素数の対照（バッチ73是正の保持）", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1.234+1i, digits=2)`), ["1.2+1i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.234+1i)`), ["1.234+1i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(3.14159+2.71828i)`), ["3.14159+2.71828i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0+0i)`), ["0+0i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0+0i, nsmall=2)`), ["0+0.00i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.234+5.678i, nsmall=3)`), ["1.234+5.678i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.5+2.5i, width=15)`), ["            1.5+            2.5i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(2.5-3.5i, digits=5, nsmall=1, width=12)`), ["         2.5-         3.5i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(Inf+1i, width=8)`), ["     Inf+       1i"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1+1i, NA), width=8)`), ["       1+       1i", "                NA"]);
  // digits の検証は複素数でも従来どおり到達する。
  assert.equal(await rMsg(`x <- prettyNum(1+1i, digits=0)`), "invalid value 0 for 'digits' argument");
});

/* ================= R31-03: 複素数 NA のフィールド幅 ================= */

test("R31-03: 型付き複素数の NA は複素フィールド幅 2*width+2 へ詰める", async () => {
  const na22 = " ".repeat(20) + "NA";
  assert.deepEqual(await rVal(`x <- prettyNum(complex(real=NA, imaginary=1), width=10)`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(complex(real=NA, imaginary=1), width=5)`), [" ".repeat(10) + "NA"]);
  assert.deepEqual(await rVal(`x <- prettyNum(as.complex(NA), width=10)`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(NA+0i, width=10)`), [na22]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(NA, 1+1i), width=10)`), [na22, "         1+         1i"]);
  // width なしでは "NA" のまま（NA の成分は統計に寄与しない）。
  assert.deepEqual(await rVal(`x <- prettyNum(complex(real=NA, imaginary=1234.5), digits=2)`), ["NA"]);
  // 対照: 実数 NA は単体幅のまま。
  assert.deepEqual(await rVal(`x <- prettyNum(NA_real_, width=10)`), ["        NA"]);
});

/* ================= R31-04: substr の as.integer 強制 ================= */

test("R31-04: substr/substring の入れ子 list 要素は NA になる", async () => {
  const naRes = async (code) => {
    const v = await rVal(code);
    assert.equal(v.length, 1, code);
    assert.ok(isNAEl(v[0]), code + " -> " + JSON.stringify(v));
  };
  await naRes(`x <- substr('abcdef', list(list(1)), list(3))`);
  await naRes(`x <- substr('abcdef', list(list('1')), 3)`);
  await naRes(`x <- substr('abcdef', list(list(NA)), 3)`);
  await naRes(`x <- substr('abcdef', list(list(TRUE)), 3)`);
  await naRes(`x <- substr('abcdef', list(list(1.5)), 3)`);
  await naRes(`x <- substr('abcdef', list(list(list(1))), 3)`);
  await naRes(`x <- substr('abcdef', list(list(NULL)), 3)`);
  await naRes(`x <- substr('abcdef', list(numeric(0)), 3)`);
  await naRes(`x <- substring('abcdef', list(list(2)), 4)`);
  await naRes(`x <- substring('abcdef', list(2), list(list(4)))`);
  await naRes(`x <- substring('abcdef', first=list(list(1)))`);
  // 混合: ベクトル要素は通常強制、入れ子要素は NA（結果長は x）。
  const mixed = await rVal(`x <- substr(c('abcdef','ghijkl'), list(1, list(2)), 4)`);
  assert.equal(mixed[0], "abcd");
  assert.ok(isNAEl(mixed[1]));
  assert.deepEqual(await rVal(`x <- substr('abcdef', list(1, list(2)), 4)`), ["abcd"]);
});

test("R31-04: 長さ2以上の要素・NULL 要素は停止する", async () => {
  // 実 R の文言は "'list' object cannot be coerced to type
  // 'integer'"。アプリの数値変換停止の文言に統一する（文言差）。
  const MSG = "数値に変換できない型です";
  assert.equal(await rMsg(`x <- substr('abcdef', list(list(1,2)), 3)`), MSG);
  assert.equal(await rMsg(`x <- substr('abcdef', list(c(1,2)), 3)`), MSG);
  assert.equal(await rMsg(`x <- substr('abcdef', list(NULL), 3)`), MSG);
  assert.equal(await rMsg(`x <- substr('abcdef', data.frame(a=1:2), 3)`), MSG);
  assert.equal(await rMsg(`x <- substring('abcdef', list(c(1,2)), 3)`), MSG);
});

test("R31-04: バッチ73の list 包み受理は保持される", async () => {
  assert.deepEqual(await rVal(`x <- substr('abcdef', list(1), list(3))`), ["abc"]);
  assert.deepEqual(await rVal(`x <- substr('abcdef', list(1,2), 3)`), ["abc"]);
  assert.deepEqual(await rVal(`x <- substr('abcdef', list('1'), list('3'))`), ["abc"]);
  assert.deepEqual(await rVal(`x <- substr('abcdef', data.frame(a=1), 3)`), ["abc"]);
  assert.deepEqual(await rVal(`x <- substring('abcdef', list(1), list(3))`), ["abc"]);
  assert.equal(await rMsg(`x <- substr('abcdef', list(), 3)`), "invalid substring arguments");
  assert.deepEqual(await rVal(`x <- substr('abcdef', 2, 4)`), ["bcd"]);
});
