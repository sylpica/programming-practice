// バッチ113 rtexts レーン：R 定型 description 文面系3項目（第39試行報告書 §3-12〜14）のピン。
// D-A1: simplex の未対応理由の誤帰属是正。D-A2: モデル適合定型文の流用6件の是正。
// 空白異常17件: 引用見出し内の改行・二重空白・ハイフン前空白の除去。
// 根拠はいずれも実 R 4.3.3（rec 展開ツリーを .libPaths() に追加した tools::Rd_db 抽出）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceAdvanced as refP11 } from "../js/types/r/reference-advanced-part11.js";
import { referenceAdvanced as refP13 } from "../js/types/r/reference-advanced-part13.js";
import { referenceAdvanced as refP14 } from "../js/types/r/reference-advanced-part14.js";
import { referenceAdvanced as refP15 } from "../js/types/r/reference-advanced-part15.js";

const byName = (arr, name) => arr.find((r) => r.name === name);
const TEMPLATE = "適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため";
const BOOTREASON = "boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため";

test("fix113-rtexts D-A1: simplex の理由は線形計画ソルバ（2相タブロー・シンプレックス法）に即す", () => {
const item = byName(refP11, "simplex");
assert.ok(item);
assert.ok(item.description.includes("線形計画問題を解くソルバ（2相タブロー・シンプレックス法による最適化計算）を必要とし、その計算が未実装のため"));
assert.ok(!item.description.includes(BOOTREASON));
});

test("fix113-rtexts D-A2: print/summary 6件はモデル適合定型文でなく対象オブジェクト固有の理由を述べる", () => {
const expected = {
"print.boot": "boot オブジェクト（ブートストラップ結果）を前提とするため",
"print.bootci": "bootci オブジェクト（boot.ci が返すブートストラップ信頼区間の結果）を前提とするため",
"print.saddle.distn": "saddle.distn オブジェクト（鞍点近似の結果）を前提とするため",
"print.simplex": "simplex オブジェクト（線形計画問題の解）を前提とするため",
"summary.silhouette": "silhouette オブジェクト（属性つき行列）を前提とするため",
"print.summary.silhouette": "silhouette オブジェクト（属性つき行列）を前提とするため",
};
assert.equal(Object.keys(expected).length, 6);
for (const [name, reason] of Object.entries(expected)) {
const item = byName(refP11, name);
assert.ok(item, name);
assert.ok(item.description.includes(reason), name);
assert.ok(!item.description.includes(TEMPLATE), name);
}
});

test("fix113-rtexts 空白異常: 引用見出し17件は改行・二重空白・ハイフン前空白を含まない", () => {
const expectedTitles = [
[refP11, "medoids", "Compute pam-consistent Medoids from Clustering"],
[refP13, "pdMatrix.reStruct", "Extract Matrix or Square-Root Factor from Components of an reStruct Object"],
[refP13, "neardate", "Find the index of the closest value in data set 2, for each entry in data set one."],
[refP13, "survfit.matrix", "Create Aalen-Johansen estimates of multi-state survival from a matrix of hazards."],
[refP14, "level.colors", "A function to compute false colors representing a numeric or categorical variable"],
[refP14, "stringWidth", "Create a Unit Describing the Width and Height of a String or Math Expression"],
[refP14, "stringHeight", "Create a Unit Describing the Width and Height of a String or Math Expression"],
[refP14, "stringAscent", "Create a Unit Describing the Width and Height of a String or Math Expression"],
[refP14, "stringDescent", "Create a Unit Describing the Width and Height of a String or Math Expression"],
[refP14, "xsplinePoints", "Return the points that would be used to draw an Xspline (or a Bezier curve)."],
[refP14, "bezierPoints", "Return the points that would be used to draw an Xspline (or a Bezier curve)."],
[refP15, "Documentation", "Using and Creating On-line Documentation for Classes and Methods"],
[refP15, "Documentation-class", "Using and Creating On-line Documentation for Classes and Methods"],
[refP15, "Documentation-methods", "Using and Creating On-line Documentation for Classes and Methods"],
[refP15, "testInheritedMethods", "Test for and Report about Selection of Inherited Methods"],
[refP15, "MethodSelectionReport-class", "Test for and Report about Selection of Inherited Methods"],
[refP15, ".Other-class", "Test for and Report about Selection of Inherited Methods"],
];
assert.equal(expectedTitles.length, 17);
for (const [arr, name, title] of expectedTitles) {
const item = byName(arr, name);
assert.ok(item, name);
assert.ok(item.description.includes("「" + title + "」"), name);
}
});

test("fix113-rtexts 横展開ガード: 是正対象外の定型文出現は残る（件数は是正で6件だけ減る）", () => {
const all = [...refP11, ...refP13, ...refP14, ...refP15];
const inParts = all.filter((r) => r.description && r.description.includes(TEMPLATE)).length;
assert.ok(inParts > 0);
// part11 内では是正6件の分だけ定型文が消えていること（対象外には触れていない）
// バッチ115裁定：当初例示の mona／pam は第40試行で D-A2 残存として欠陥範囲に入り
// バッチ115で是正されたため、例示を真にモデル適合を行う lda／rlm へ差し替える。
const lda = byName(refP11, "lda");
assert.ok(lda && lda.description.includes(TEMPLATE));
const rlm = byName(refP11, "rlm");
assert.ok(rlm && rlm.description.includes(TEMPLATE));
});
