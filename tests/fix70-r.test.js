// 修正バッチ70・R レーン：第26試行監査 R 所見 R-R27-01／02（P3×2）の
// 是正＋未確認候補 UC-R-R27-01 の裁定（実 R 4.3.3 実走で確定し是正範囲
// に含めた）。期待値は全て実 R 4.3.3 の実走で実測して固定した。
// - R-R27-01：norm の type 照合が先頭1文字切り捨てで、実 R が長さ1
//   規則で停止する形を受理して値を捏造していた。是正は norm 本体＋
//   .Internal(La_dlange) の検証規律そのもの（文字ベクトル検査→
//   type[1] の長さ1検査→受理集合 M／1／O／I／F／E の照合。'2' は
//   identical("2", type) の単独形のみ本体分岐）。
// - R-R27-02：norm の NA・list 形の停止文言に内部表現 "[object Object]"
//   が含まれていた。同型機構（String() での生要素の文言化）の走査で
//   as.vector／vector の mode 停止文言にも同じ漏れを検出し、実 R の
//   文言・規律で併せて是正した。
// - UC-R-R27-01：norm type='E'／'e' は実 R が受理し Frobenius ノルム
//   と同値を返すことを実走で確定したため、是正範囲に含めて受理した。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  return d;
}
const dR = await makeDef("r");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const expectROut = async (code, expected) => {
  const r = await runR(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};
const expectRErr = async (code, message) => {
  const r = await runR(code);
  assert.equal(errOf(r), message, code);
};

const M = "matrix(c(3,0,0,4), nrow=2)";
const NORM = (t) => `print(norm(${M}, type=${t}))`;
const MUST_CHAR = "'type' must be a character string";
const LEN1 = (v) =>
  `argument type[1]='${v}' must be a character string of string length 1`;
const ONEOF = (v) =>
  `argument type[1]='${v}' must be one of 'M','1','O','I','F' or 'E'`;
const SVD_STOP =
  "norm: type = \"2\"（スペクトルノルム）は特異値分解を前提とするため未対応です";

/* ---------- R-R27-01：受理形（従来どおり） ---------- */
test("fix70-r R-R27-01: norm の長さ1受理形は従来どおり計算する", async () => {
  await expectROut(NORM("'O'"), ["4"]);
  await expectROut(NORM("'o'"), ["4"]);
  await expectROut(NORM("'1'"), ["4"]);
  await expectROut(NORM("'I'"), ["4"]);
  await expectROut(NORM("'i'"), ["4"]);
  await expectROut(NORM("'F'"), ["5"]);
  await expectROut(NORM("'f'"), ["5"]);
  await expectROut(NORM("'M'"), ["4"]);
  await expectROut(NORM("'m'"), ["4"]);
  await expectROut(`print(norm(${M}))`, ["4"]);
  // 長さ>1 ベクトルは type[1] で裁定（実 R も先頭要素で計算）
  await expectROut(NORM("c('O','F')"), ["4"]);
  await expectROut(NORM("c('F','O')"), ["5"]);
});

/* ---------- UC-R-R27-01（確定→是正範囲）：'E'／'e' の受理 ---------- */
test("fix70-r UC-R-R27-01: norm type='E'/'e' は Frobenius と同値で受理", async () => {
  await expectROut(NORM("'E'"), ["5"]);
  await expectROut(NORM("'e'"), ["5"]);
  await expectROut(
    "print(norm(matrix(c(1,2,3,4), nrow=2), type='E'))",
    ["5.477225575051661"],
  );
  await expectROut(
    "print(norm(matrix(c(1,2,3,4), nrow=2), type='F'))",
    ["5.477225575051661"],
  );
});

/* ---------- R-R27-01：長さ>1 文字列は長さ1規則で停止（値の捏造の是正） ---------- */
test("fix70-r R-R27-01: 長さ>1 の type は実 R の長さ1文言で停止", async () => {
  await expectRErr(NORM("'One'"), LEN1("One"));
  await expectRErr(NORM("'oX'"), LEN1("oX"));
  await expectRErr(NORM("'OO'"), LEN1("OO"));
  await expectRErr(NORM("'F2'"), LEN1("F2"));
  await expectRErr(NORM("''"), LEN1(""));
  await expectRErr(NORM("' e'"), LEN1(" e"));
  await expectRErr(NORM("c('One','O')"), LEN1("One"));
  await expectRErr(NORM("character(0)"), LEN1("NA"));
  await expectRErr(NORM("as.character(NA)"), LEN1("NA"));
});

/* ---------- R-R27-01：受理集合外の長さ1文字は one-of 文言で停止 ---------- */
test("fix70-r R-R27-01: 受理集合外の長さ1文字は実 R の one-of 文言で停止", async () => {
  await expectRErr(NORM("'X'"), ONEOF("X"));
  await expectRErr(NORM("'x'"), ONEOF("x"));
  await expectRErr(NORM("'0'"), ONEOF("0"));
  await expectRErr(NORM("'9'"), ONEOF("9"));
  // '2' は単独形のみ本体分岐。ベクトル内では .Internal 側で one-of 停止
  await expectRErr(NORM("c('2','F')"), ONEOF("2"));
});

/* ---------- R-R27-01／02：文字ベクトルでない type は実 R 文言で停止 ---------- */
test("fix70-r R-R27-01/02: 非文字の type は 'type' must be a character string で停止し内部表現を出さない", async () => {
  await expectRErr(NORM("1"), MUST_CHAR);
  await expectRErr(NORM("2"), MUST_CHAR);
  await expectRErr(NORM("2.5"), MUST_CHAR);
  await expectRErr(NORM("TRUE"), MUST_CHAR);
  await expectRErr(NORM("NA"), MUST_CHAR);
  await expectRErr(NORM("NULL"), MUST_CHAR);
  await expectRErr(NORM("list('O')"), MUST_CHAR);
  await expectRErr(NORM("list(1)"), MUST_CHAR);
});

/* ---------- R-R27-01：'2' の正直な停止と NA の優先順位 ---------- */
test("fix70-r R-R27-01: type='2' 単独形は SVD 未対応の正直な停止を維持", async () => {
  await expectRErr(NORM("'2'"), SVD_STOP);
  await expectRErr(NORM("c('2')"), SVD_STOP);
});
test("fix70-r R-R27-01: NA を含む行列では検証が先、受理形では NA が返る", async () => {
  await expectRErr(
    "print(norm(matrix(c(NA,0,0,4), nrow=2), type='One'))",
    LEN1("One"),
  );
  await expectROut("print(norm(matrix(c(NA,0,0,4), nrow=2), type='O'))", [
    "NA",
  ]);
  await expectROut("print(norm(matrix(c(NA,0,0,4), nrow=2), type='2'))", [
    "NA",
  ]);
});

/* ---------- R-R27-02 同型：as.vector の mode 停止文言 ---------- */
test("fix70-r R-R27-02同型: as.vector の非文字列 mode は invalid 'mode' argument で停止", async () => {
  const INV = "invalid 'mode' argument";
  await expectRErr("print(as.vector(c(1,2), mode=NA))", INV);
  await expectRErr("print(as.vector(c(1,2), mode=as.character(NA)))", INV);
  await expectRErr("print(as.vector(c(1,2), mode=list('O')))", INV);
  await expectRErr("print(as.vector(c(1,2), mode=list(1)))", INV);
  await expectRErr("print(as.vector(c(1,2), mode=1))", INV);
  await expectRErr("print(as.vector(c(1,2), mode=TRUE))", INV);
  await expectRErr("print(as.vector(c(1,2), mode=NULL))", INV);
  await expectRErr("print(as.vector(c(1,2), mode=character(0)))", INV);
  await expectRErr("print(as.vector(c(1,2), mode=c('double','integer')))", INV);
  // 正常形は不変
  await expectROut("print(as.vector(c(1,2), mode='double'))", ["c(1, 2)"]);
  await expectROut("print(as.vector(c(1,2), mode='character'))", [
    'c("1", "2")',
  ]);
});

/* ---------- R-R27-02 同型：vector の mode 停止文言 ---------- */
test("fix70-r R-R27-02同型: vector の list 形 mode は R の文字変換名で停止", async () => {
  await expectRErr(
    "print(vector(mode=list('O'), length=1))",
    "vector: cannot make a vector of mode 'O'.",
  );
  await expectRErr(
    "print(vector(mode=list(1), length=1))",
    "vector: cannot make a vector of mode '1'.",
  );
  await expectRErr(
    "print(vector(mode=list(NA), length=1))",
    "vector: cannot make a vector of mode 'NA'.",
  );
  await expectRErr(
    "print(vector(mode='foo', length=1))",
    "vector: cannot make a vector of mode 'foo'.",
  );
  await expectRErr("print(vector(mode=NULL, length=1))", "invalid 'mode' argument");
  await expectROut("print(vector(mode='numeric', length=2))", ["c(0, 0)"]);
});

/* ---------- finisher 補修：vector の素の NA 形 mode ---------- */
test("fix70-r finisher: vector(mode=NA) は実 R どおり mode 'NA' の cannot-make で停止", async () => {
  await expectRErr(
    "print(vector(mode=NA, length=1))",
    "vector: cannot make a vector of mode 'NA'.",
  );
  await expectRErr(
    "print(vector(mode=as.character(NA), length=1))",
    "vector: cannot make a vector of mode 'NA'.",
  );
  await expectRErr(
    "print(vector(mode=character(0), length=1))",
    "invalid 'mode' argument",
  );
});
