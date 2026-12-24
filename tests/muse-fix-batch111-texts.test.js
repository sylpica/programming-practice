// バッチ111 texts レーン：文面事実誤り4群15件（監査38 §3-11〜14、RG-1539）のピン。
// いずれも実 CPython 3.12.3（実走＋ソース）／実 R 4.3.3（実走＋公式 Rd）の
// 2経路で裏付けた事実に固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceAdvanced as pyNetrc } from "../js/types/python/reference-advanced-netrc.js";
import { referenceAdvanced as refP1 } from "../js/types/r/reference-advanced-part1.js";
import { referenceAdvanced as refP2 } from "../js/types/r/reference-advanced-part2.js";
import { referenceAdvanced as refP6 } from "../js/types/r/reference-advanced-part6.js";

const byName = (arr, name) => arr.find((r) => r.name === name);

test("fix111-texts: netrc.netrc.__repr__ はパスワード平文を含む旨を述べる", () => {
  const item = byName(pyNetrc, "netrc.netrc.__repr__");
  assert.ok(item);
  assert.ok(item.description.includes("パスワードも伏せ字にされず、そのまま平文で含まれる"));
  assert.ok(!item.description.includes("パスワードは伏せ字にされる"));
});

test("fix111-texts: agrep/agrepl の caution は fixed=FALSE で正規表現解釈と述べる", () => {
  for (const name of ["agrep", "agrepl"]) {
    const item = byName(refP1, name);
    assert.ok(item, name);
    assert.ok(item.caution.includes("fixed=FALSEではパターンは正規表現として解釈されます"), name);
    assert.ok(!item.caution.includes("解釈されません"), name);
  }
});

const GAMMA_EXPECTED = {
  beta: "beta は R では非負の引数に対して定義され、引数のいずれかが0のとき Inf になります。負の引数では NaN になります（警告が出ます）。",
  choose: "choose の n が負の場合等は定義が拡張されています（例：choose(-5, 2) = 15）。k が負のとき、または k が n より大きいときは 0 になります。",
  digamma: "digamma は0と負の整数では NaN になります（警告が出ます）。",
  factorial: "factorial は負の整数では NaN になります（警告が出ます）。大きな引数ではオーバーフローして Inf になります。",
  gamma: "gamma は0と負の整数では NaN になります（警告が出ます）。大きな引数ではオーバーフローして Inf になります。",
  lbeta: "lbeta は引数のいずれかが0のとき Inf になります。負の引数では NaN になります（警告が出ます）。",
  lchoose: "lchoose は choose の絶対値の自然対数です。choose の n が負の場合等は定義が拡張されています。choose の値が0になるとき、lchoose は -Inf になります。",
  lfactorial: "lfactorial は負の整数では Inf になります（lfactorial(x) = lgamma(x + 1) であり、lgamma は0と負の整数で Inf になるため）。大きな引数でも対数を取るため有限の値を返します。",
  lgamma: "lgamma は0と負の整数では Inf になります。対数を取るため、gamma がオーバーフローする大きな引数でも有限の値を返します。",
  psigamma: "psigamma は0と負の整数では、deriv が偶数のとき NaN になります（警告が出ます）。deriv が奇数のときは Inf になります。",
  trigamma: "trigamma は0と負の整数では Inf になります。",
};

test("fix111-texts: gamma 族11件の caution は項目別の正確な文面に置換されている", () => {
  assert.equal(Object.keys(GAMMA_EXPECTED).length, 11);
  for (const [name, caution] of Object.entries(GAMMA_EXPECTED)) {
    const item = byName(refP2, name);
    assert.ok(item, name);
    assert.equal(item.caution, caution, name);
  }
  for (const item of refP2) {
    assert.ok(!(item.caution || "").includes("gammaは負の整数ではInf"), item.name);
  }
});

test("fix111-texts: model.tables の syntax は R 4.3.3 公式 usage（aov メソッド）に一致する", () => {
  const item = byName(refP6, "model.tables");
  assert.ok(item);
  assert.equal(item.syntax, 'model.tables(x, type = "effects", se = FALSE, cterms, ...)');
});
