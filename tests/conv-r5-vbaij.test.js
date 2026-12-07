import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

// CONV-R5-VBAIJ（収束判定ラウンド第4試行・VBA-IJ レーン）で新規に見つけた
// 実質的欠陥への回帰テスト。期待値は一次情報から導いた:
// - VBA 演算子優先順位と論理演算の実効値型: MS-VBAL 5.6.9.1 / 5.6.9.8 / 5.6.9.8.1
// - リテラル型サフィックス: MS-VBAL の数値リテラル定義（% Integer / & Long /
//   ! Single / # Double / @ Currency）
// - Print リスト: MS-VBAL 5.4.5.8.1（output-list は output-item の列挙。
//   Eqv/Imp/Like/Is は式の開始にならない）
// - IIf/Choose/Switch の由来: 選択された分岐の値のサブタイプがそのまま返る
// - ImageJ の引数個数検証: 公式 functions.html のシグネチャ（log(n) は1引数、
//   toString(number[, decimalPlaces]) は1〜2引数）。プロトタイプ汚染で
//   検証が無効化されないこと。
// 詳細は docs/audit/CONV-R5-VBAIJ.md。
const vba = getDefinition("vba");
const vrun = async (code) =>
  vba.simulate(`Sub Main()\n${code}\nEnd Sub`, structuredClone(vba.model.defaults));
const vouts = async (code) => {
  const r = await vrun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, code);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const v1 = async (expr) => (await vouts(`Debug.Print ${expr}`))[0];
const vstop = async (code) => {
  const r = await vrun(code);
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} は停止するはず`);
  return e;
};

test("CONV-R5 A-05: And > Or > Xor の優先順位（MS-VBAL 5.6.9.1）", async () => {
  // Or が Xor より強い: True Or (False Xor True) = True Or True → 括弧解釈では
  // (True Or False) Xor True = False が正しい（Xor が最弱）。
  assert.equal(await v1("True Or False Xor True"), "False");
  assert.equal(await v1("True Xor True Or False"), "False");
  assert.equal(await v1("1 Or 2 Xor 3"), "0"); // (1 Or 2)=3, 3 Xor 3=0
  // 既存の正しい優先順位は不変
  assert.equal(await v1("2 ^ 3 ^ 2"), "64"); // 左結合
  assert.equal(await v1("-2 ^ 2"), "-4"); // ^ が単項マイナスより強い
  assert.equal(await v1("Not True And False"), "False"); // Not > And
});

test("CONV-R5 由来: 論理演算 And/Or/Xor の実効値型（MS-VBAL 5.6.9.8）", async () => {
  assert.equal(await v1("VarType(CByte(5) And CByte(1))"), "17"); // Byte x Byte -> Byte
  assert.equal(await v1("VarType(CByte(5) Or 1)"), "2"); // Byte x Integer -> Integer
  assert.equal(await v1("VarType(5 And 1)"), "2"); // Integer
  assert.equal(await v1("VarType(CLng(5) Xor 1)"), "3"); // Long が関与 -> Long
  assert.equal(await v1("VarType(CSng(5) And 1)"), "3"); // Single が関与 -> Long
  assert.equal(await v1("VarType(CDec(5) And 1)"), "3"); // Decimal が関与 -> Long
  assert.equal(await v1("VarType(CCur(5) Or 0)"), "3"); // Currency -> Long
  assert.equal(await v1("VarType(CDate(\"2024/1/1\") And 1)"), "3"); // Date -> Long
  assert.equal(await v1("VarType(\"5\" And 1)"), "3"); // String が関与 -> Long
  assert.equal(await v1("TypeName(CDec(5) And 1)"), "Long");
  assert.equal(await v1("VarType(True And False)"), "11"); // Boolean x Boolean
});

test("CONV-R5 由来: 単項 Not の実効値型（MS-VBAL 5.6.9.8.1）", async () => {
  assert.equal(await v1("VarType(Not CByte(5))"), "17"); // Byte -> Byte
  assert.equal(await v1("VarType(Not True)"), "11"); // Boolean -> Boolean
  assert.equal(await v1("VarType(Not 5)"), "2"); // Integer -> Integer
  assert.equal(await v1("VarType(Not CLng(5))"), "3"); // Long -> Long
  assert.equal(await v1("VarType(Not CSng(5))"), "3"); // Single -> Long
  assert.equal(await v1("VarType(Not CDec(5))"), "3"); // Decimal -> Long
  assert.equal(await v1("VarType(Not CCur(5))"), "3"); // Currency -> Long
});

test("CONV-R5 由来: リテラル型サフィックスが VarType/TypeName に残る", async () => {
  assert.equal(await v1("VarType(123&)"), "3"); // Long
  assert.equal(await v1("VarType(5!)"), "4"); // Single
  assert.equal(await v1("VarType(5.5!)"), "4");
  assert.equal(await v1("VarType(5@)"), "6"); // Currency
  assert.equal(await v1("VarType(5%)"), "2"); // Integer
  assert.equal(await v1("VarType(1.5#)"), "5"); // Double
  assert.equal(await v1("VarType(-123&)"), "3"); // 単項マイナスでも保持
  assert.equal(await v1("VarType(123& + 0)"), "3"); // 合成でも保持
  assert.equal(await v1("VarType(&HFF&)"), "3"); // 16進リテラルの & サフィックス
  assert.equal(await v1("TypeName(123&)"), "Long");
  assert.equal(await v1("TypeName(5@)"), "Currency");
});

test("CONV-R5 Print リスト: Eqv/Like/Is で始まる項目は名指しで停止する", async () => {
  const e1 = await vstop("Debug.Print True Eqv False");
  assert.match(e1.message, /Eqv/);
  const e2 = await vstop("Debug.Print 1 Like 2");
  assert.match(e2.message, /Like/);
  // 並置項目（暗黙の ; 区切り、MS-VBAL 5.4.5.8.1）は従来どおり動く
  assert.deepEqual(await vouts("Debug.Print 1 2"), ["12"]);
  assert.deepEqual(await vouts('Debug.Print "a" "b"'), ["ab"]);
});

test("CONV-R5 由来: IIf/Choose/Switch は選択側の由来を返す", async () => {
  assert.equal(await v1("VarType(IIf(True, CDec(5), 1))"), "14");
  assert.equal(await v1("VarType(IIf(False, 1, CDec(5)))"), "14");
  assert.equal(await v1("VarType(IIf(True, 5, 9))"), "2");
  assert.equal(await v1("TypeName(IIf(True, CDec(5), 1))"), "Decimal");
  assert.equal(await v1("VarType(Choose(1, CDec(5), 2))"), "14");
  assert.equal(await v1("VarType(Choose(2, 1, CSng(2)))"), "4");
  assert.equal(await v1("VarType(Switch(1 < 2, CDec(5), True, 9))"), "14");
  assert.equal(await v1("VarType(Switch(False, 1, True, CDec(5)))"), "14");
});

/* ---------------- ImageJ ---------------- */
applyAdvancedEngine(ijDefinition);
const ij = ijDefinition;
const irun = async (code) => ij.simulate(code, structuredClone(ij.model.defaults));
const iouts = async (code) => {
  const r = await irun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, code);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const ierr = async (code) => {
  const r = await irun(code);
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで停止するはず`);
  return e;
};

test("CONV-R5 IJ 引数個数: log は1引数ちょうど（公式シグネチャ log(n)）", async () => {
  assert.match((await ierr("x = log();")).message, /引数の数が違います/);
  assert.match((await ierr("x = log(1, 2);")).message, /引数の数が違います/);
  const v = Number((await iouts("print(log(10));"))[0]);
  // 表示はモデルの数値書式（小数4桁まで）に従う
  assert.ok(Math.abs(v - Math.log(10)) < 1e-4, `log(10) = ${v}`);
});

test("CONV-R5 IJ 引数個数: toString の検証がプロトタイプ汚染で無効化されない", async () => {
  assert.match((await ierr("x = toString();")).message, /引数の数が違います/);
  assert.match((await ierr("x = toString(1, 2, 3);")).message, /引数の数が違います/);
  assert.deepEqual(await iouts("print(toString(255));"), ["255"]);
  // CONV-R8-IJ 修正（第7試行 D-R8-1）: s.toString() のメソッド形は実 ImageJ に
  // 無い（Interpreter.runStringFunction の分岐に toString が無く、default で
  // "String function expected" エラー）。従来の「メソッド形も受理」は誤りで、
  // 真の原因で止まる形に期待値を是正した。証拠は docs/audit/CONV-R8-IJ.md。
  assert.match((await ierr('s = "abc"; print(s.toString());')).message, /toString はメソッド形式では使えません/);
});

test("CONV-R5 文面: Oct の caution は Oct の例で説明する / If の caution はエラー94を開示する", async () => {
  const { loadAdvanced } = await import("../js/core/advanced-loader.js");
  const { mergeCatalog } = await import("../js/core/catalog.js");
  const adv = await loadAdvanced(vba, { refresh: true });
  const items = mergeCatalog(vba, adv).reference;
  const oct = items.find((i) => i.name === "Oct");
  assert.match(oct.caution, /Oct\(-1\) は "177777"/);
  assert.doesNotMatch(oct.caution, /Hex\(-1\)/);
  const ifItem = items.find((i) => i.name === "If");
  assert.match(ifItem.caution, /エラー94/);
  const { definition: ijDef2 } = await import("../js/types/imagej/index.js");
  const advIj = await loadAdvanced(ijDef2, { refresh: true });
  const gl = mergeCatalog(ijDef2, advIj).glossary;
  const ortho = gl.find((g) => String(g[0]).includes("直交ビュー"));
  assert.match(ortho[1], /状態取得のみ対応/);
});
