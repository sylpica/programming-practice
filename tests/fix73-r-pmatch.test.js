// 修正バッチ73・R-PMATCH レーン回帰テスト（第29試行監査の是正）
// 対象:
// - R-PMATCH-R30-01（P2）≡ G05-R30-03: prettyNum が ... 経由の digits
//   引数を黙って無視し、実 R と異なる表示を返していた（formatC は
//   尊重しており prettyNum に局在）。実 R 4.3.3 は prettyNum の
//   数値・論理・複素数要素に format(digits) を適用するため、digits
//   の解決（前方一致・検証・範囲）を format の規則で実装し、
//   formatScalarR を digits 引数化した。
// - R-PMATCH-R30-02（P3）: structure() が長さ1スカラーのカスタム
//   属性を黙って破棄し attr が NULL を返していた。属性設定時に
//   長さ1ベクトルへ包み直して保持機構へ乗せる。同型のデータ
//   フレームへのカスタム属性の黙った破棄も併せて是正。
// - R-PMATCH-R30-03（P3）: 実 R が受理する数値引数の list 包みを
//   虚偽原因「数値に変換できない型です」で停止していた。対象は
//   formatC の width（C 層の i.strlen+2 左寄せ規則まで実測再現）、
//   prettyNum の big.interval／small.interval（数値・複素数パス）、
//   substr／substring の start／stop・first／last。
// - R-PMATCH-R30-04（P3）: round(digits=list(2)) を黙って NA で
//   返していた。digitsVec が list／データフレームを
//   "non-numeric argument to mathematical function" で停止する。
//   複素数パスは実 R が list 包みを受理するため平坦化して受理。
// 保持（統括裁定）: UC-R-PMATCH-R30-01／02（両者停止の文言差）は
// 本レーンでは変更しない。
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

/* ================= R30-01: prettyNum の digits ================= */

test("R30-01: prettyNum が digits を format の規則で尊重する", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, digits=4)`), ["12346"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, digits=2)`), ["12346"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, digits=10)`), ["12345.678"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, digits=7)`), ["12345.68"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.000123456, digits=2)`), ["0.00012"]);
  assert.deepEqual(await rVal(`x <- prettyNum(0.000123456, digits=7)`), ["0.000123456"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, digits=1)`), ["1234"]);
  assert.deepEqual(await rVal(`x <- prettyNum(123456.5, digits=3)`), ["123456"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1.2345, digits=2)`), ["1.2"]);
  // 長さ>1 は先頭要素を使う。文字列・論理も as.integer 相当で解釈。
  assert.deepEqual(await rVal(`x <- prettyNum(1234.5, digits=c(1,2))`), ["1234"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, digits='4')`), ["12346"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, digits=TRUE)`), ["12346"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, digits=2.7)`), ["12346"]);
  // ベクトルは要素ごとに format を適用する（実 R の vapply 形）。
  assert.deepEqual(await rVal(`x <- prettyNum(c(12345.678, 0.000123456), digits=3)`), ["12346", "0.000123"]);
  assert.deepEqual(await rVal(`x <- prettyNum(c(1.5, 200), digits=3)`), ["1.5", "200"]);
  // マーク併用時も digits が先に効く。
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.891, digits=5, big.mark=',')`), ["1,234,568"]);
  // 上限 22 桁まで有効数字が展開される。
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, digits=22)`), ["12345.67799999999988358"]);
  // 前方一致（di／dig）も format の digits に届く。
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, dig=2)`), ["12346"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678, di=2)`), ["12346"]);
  // 複素数は実部・虚部に digits が効く。
  assert.deepEqual(await rVal(`x <- prettyNum(1.234+1i, digits=2)`), ["1.2+1i"]);
  // 無指定・文字入力は従来どおり（文字入力では検証自体が到達しない）。
  assert.deepEqual(await rVal(`x <- prettyNum(12345.678)`), ["12345.68"]);
  assert.deepEqual(await rVal(`x <- prettyNum('12345.678', digits=2)`), ["12345.678"]);
  assert.deepEqual(await rVal(`x <- prettyNum('12345.678', digits=0)`), ["12345.678"]);
  assert.deepEqual(await rVal(`x <- prettyNum(numeric(0), digits=0)`), []);
});

test("R30-01: prettyNum の digits 検証が実 R と一致する", async () => {
  const NAINT = "invalid value -2147483648 for 'digits' argument";
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=list(4))`), NAINT);
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=NA)`), NAINT);
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=numeric(0))`), NAINT);
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits='a')`), NAINT);
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=Inf)`), NAINT);
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=0)`), "invalid value 0 for 'digits' argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=-1)`), "invalid value -1 for 'digits' argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=-2.7)`), "invalid value -2 for 'digits' argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=0.5)`), "invalid value 0 for 'digits' argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=23)`), "invalid value 23 for 'digits' argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.678, digits=100)`), "invalid value 100 for 'digits' argument");
  // 論理・NA・複素数のパスでも検証が到達する。
  assert.equal(await rMsg(`x <- prettyNum(TRUE, digits=0)`), "invalid value 0 for 'digits' argument");
  assert.equal(await rMsg(`x <- prettyNum(NA_real_, digits=0)`), "invalid value 0 for 'digits' argument");
  assert.equal(await rMsg(`x <- prettyNum(1+1i, digits=0)`), "invalid value 0 for 'digits' argument");
  // "d" は format の複数仮引数に一致するため曖昧で停止する。
  assert.equal(await rMsg(`x <- prettyNum(12345.678, d=2)`), "argument 2 matches multiple formal arguments");
  // 対照: formatC の digits は従来どおり効く（欠陥は prettyNum に局在）。
  assert.deepEqual(await rVal(`x <- formatC(12345.678, digits=2)`), ["1.2e+04"]);
});

/* ================= R30-02: structure のスカラー属性 ================= */

test("R30-02: structure が長さ1スカラーのカスタム属性を保持する", async () => {
  assert.equal(await rVal(`x <- attr(structure(1, foo=2), 'foo')`), 2);
  assert.equal(await rVal(`x <- attr(structure(1, foo=2), 'fo')`), 2);
  assert.equal(await rVal(`x <- attr(structure(1, foo=2), 'foo', exact=TRUE)`), 2);
  assert.equal(await rVal(`x <- attr(structure('a', foo=2), 'foo')`), 2);
  assert.equal(await rVal(`x <- attr(structure(TRUE, foo=2), 'foo')`), 2);
  assert.equal(await rVal(`x <- attr(structure(NA, foo=2), 'foo')`), 2);
  assert.equal(await rVal(`x <- attr(structure(1+1i, foo=2), 'foo')`), 2);
  // attributes() は属性リストを返す。
  const attrs = await rVal(`x <- attributes(structure(1, foo=2))`);
  assert.deepEqual(attrs.items, [2]);
  assert.deepEqual(attrs.names, ["foo"]);
  const attrs2 = await rVal(`x <- attributes(structure(1, foo=2, bar='x'))`);
  assert.deepEqual(attrs2.items, [2, "x"]);
  assert.deepEqual(attrs2.names, ["foo", "bar"]);
  // names／class もスカラーで保持される。
  assert.deepEqual(await rVal(`x <- names(structure(1, names='a'))`), ["a"]);
  assert.deepEqual(await rVal(`x <- attr(structure(1, class='foo'), 'class')`), ["foo"]);
  // 属性なし・NULL 属性はスカラーのまま（包み直しをしない）。
  assert.equal(await rVal(`x <- structure(1)`), 1);
  assert.equal(await rVal(`x <- structure(1, foo=NULL)`), 1);
  assert.equal(await rVal(`x <- length(structure(1, foo=2))`), 1);
  assert.equal(await rVal(`x <- typeof(structure(1, foo=2))`), "double");
  // 対照: ベクトル形は従来どおり。
  assert.equal(await rVal(`x <- attr(structure(c(1,2), foo=2), 'foo')`), 2);
  // 同型: データフレームへのカスタム属性も保持される。
  assert.equal(await rVal(`x <- attr(structure(data.frame(a=1), foo=2), 'foo')`), 2);
});

/* ================= R30-03: 数値引数の list 包み ================= */

test("R30-03: formatC の width の list 包みが実 R の規則で受理される", async () => {
  // C 層規則: i.strlen + 2 の長さへ右側空白埋め（左寄せ）。
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=list(5), digits=2)`), ["1.2         "]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=list('8'), digits=2)`), ["1.2         "]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=list(-5), digits=2)`), ["1.2         "]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=data.frame(a=5), digits=2)`), ["1.2         "]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=list(5), digits=3)`), ["1.23         "]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=list(5), digits=2, format='f')`), ["1.23   "]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=list(5), digits=2, format='e')`), ["1.23e+00    "]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=list(5), digits=2, flag='+')`), ["+1.2        "]);
  assert.deepEqual(await rVal(`x <- formatC(c(1.234, 56.78), width=list(5), digits=2)`), ["1.2         ", "57          "]);
  // 要素 0 は通常の width=0 規則（width <- digits）へ進む。
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=list(0), digits=2)`), ["1.2"]);
  // 裁定形は実 R と一致する。
  assert.equal(await rMsg(`x <- formatC(1.234, width=list(5,6), digits=2)`), "the condition has length > 1");
  assert.equal(await rMsg(`x <- formatC(1.234, width=list(), digits=2)`), "argument is of length zero");
  assert.equal(await rMsg(`x <- formatC(1.234, width=list(NA), digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC(1.234, width=list('x'), digits=2)`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- formatC('abc', width=list(5))`), "invalid 'width' argument");
  // 対照: 素形は不変。digits の list 包みは実 R も停止（対象外）。
  assert.deepEqual(await rVal(`x <- formatC(1.234, width=5, digits=2)`), ["  1.2"]);
  assert.equal(await rMsg(`x <- formatC(1.234, digits=list(2))`), "数値に変換できない型です");
});

test("R30-03: prettyNum の interval と substr の list 包みが受理される", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.8, big.interval=list(3))`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.8, small.interval=list(5))`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.8, big.interval=list(3,4))`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.8, big.interval=list('3'))`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.8, big.interval=data.frame(a=3))`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.8, big.interval=list(NA))`), ["1234568"]);
  assert.deepEqual(await rVal(`x <- prettyNum(1234567.8, big.interval=list())`), ["1234568"]);
  // 文字パスでは実 R も停止するため受理しない（文言は従来どおり）。
  assert.equal(await rMsg(`x <- prettyNum('1234567.8', big.mark=',', big.interval=list(3))`), "数値に変換できない型です");
  // substr／substring の start／stop・first／last。
  assert.deepEqual(await rVal(`x <- substr('abcdef', list(1), list(3))`), ["abc"]);
  assert.deepEqual(await rVal(`x <- substr('abcdef', list(1,2), 3)`), ["abc"]);
  assert.deepEqual(await rVal(`x <- substr('abcdef', list('1'), list('3'))`), ["abc"]);
  assert.deepEqual(await rVal(`x <- substr('abcdef', data.frame(a=1), 3)`), ["abc"]);
  assert.deepEqual(await rVal(`x <- substring('abcdef', list(1), list(3))`), ["abc"]);
  assert.equal(await rMsg(`x <- substr('abcdef', list(), 3)`), "invalid substring arguments");
});

/* ================= R30-04: round／signif の digits=list ================= */

test("R30-04: round／signif の digits の list 包みが実 R どおり停止する", async () => {
  const MSG = "non-numeric argument to mathematical function";
  assert.equal(await rMsg(`x <- round(1.234, digits=list(2))`), MSG);
  assert.equal(await rMsg(`x <- round(1.234, digits=list(2,3))`), MSG);
  assert.equal(await rMsg(`x <- round(1.234, digits=list())`), MSG);
  assert.equal(await rMsg(`x <- round(1.234, digits=list('2'))`), MSG);
  assert.equal(await rMsg(`x <- round(1.234, digits=list(TRUE))`), MSG);
  assert.equal(await rMsg(`x <- round(1.234, digits=data.frame(a=2))`), MSG);
  assert.equal(await rMsg(`x <- signif(12345, digits=list(2))`), MSG);
  // 対照: 素形・ベクトル形は不変。複素数パスは実 R が受理する。
  assert.deepEqual(await rVal(`x <- round(1.234, digits=2)`), [1.23]);
  assert.deepEqual(await rVal(`x <- signif(12345, digits=2)`), [12000]);
  const cx = await rVal(`x <- round(1.234+2i, digits=list(2))`);
  assert.equal(cx[0].re, 1.23);
  assert.equal(cx[0].im, 2);
});
