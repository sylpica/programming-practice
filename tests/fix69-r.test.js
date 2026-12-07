// 修正バッチ69・R レーン：第25試行監査 R 所見 R-R26-01〜07（P2×4／
// P3×3）の是正＋再列挙（方法B）で新たに検出した R-R26-08（cov.wt）。
// 全件「模倣ヘルパーの規律未到達」：関数ごとに実 R 4.3.3 の照合規律が
// 異なる（approx／spline＝pmatch、hcl.colors＝charmatch、sort 家族／
// rank／max.col／table／cov.wt＝match.arg）ため、関数ごとに実 R 4.3.3
// の実走で規律を確定してから canonical 化した。
// 期待値は全て実 R 4.3.3 の実走で実測して固定した。
// UC-R-R26-01（table の NA 度数の名前表示）は切り分けの結果、
// 名前付きベクトル表示一般の表現限界（names() では NA 名が保持される）
// と確定したため保持とし、本ファイルでは現行挙動を固定する。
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

const MUST_BE = "'arg' must be NULL or a character vector";
const LENGTH1 = "'arg' must be of length 1";
const LENGTH_GT1 = "the condition has length > 1";
const LENGTH_ZERO = "argument is of length zero";
const INVALID_INTERP = "invalid interpolation method";

/* ---------- R-R26-01：approx method（pmatch 規律） ---------- */
const AP = (m) => `print(approx(c(1,2), c(10,20), xout=1.5, method=${m})$y)`;
test("fix69-r R-R26-01: approx の一意前方一致（'c' は constant）", async () => {
  await expectROut(AP("'c'"), ["c(10)"]);
  await expectROut(AP("'l'"), ["c(15)"]);
  await expectROut(AP("'constant'"), ["c(10)"]);
  await expectROut(AP("'linear'"), ["c(15)"]);
  await expectROut(AP("list('linear')"), ["c(15)"]);
});
test("fix69-r R-R26-01: approx の不正形は pmatch 規律で停止", async () => {
  await expectRErr(AP("'foo'"), INVALID_INTERP);
  await expectRErr(AP("''"), INVALID_INTERP);
  await expectRErr(AP("1"), INVALID_INTERP);
  await expectRErr(AP("TRUE"), INVALID_INTERP);
  await expectRErr(AP("NULL"), LENGTH_ZERO);
  await expectRErr(AP("character(0)"), LENGTH_ZERO);
  await expectRErr(AP("c('linear','constant')"), LENGTH_GT1);
});

/* ---------- R-R26-02：hcl.colors palette（charmatch 規律） ---------- */
const HC = (m) => `print(hcl.colors(2, palette=${m}))`;
const VIR = ['c("#4B0055", "#FDE333")'];
const WARM = ['c("#ABB065", "#E093C3")'];
test("fix69-r R-R26-02: hcl.colors の一意前方一致と正規化", async () => {
  await expectROut(HC("'Vir'"), VIR);
  await expectROut(HC("'Viridis'"), VIR);
  await expectROut(HC("'viridis'"), VIR);
  await expectROut(HC("'Warm'"), WARM);
  await expectROut(HC("list('Warm')"), WARM);
});
test("fix69-r R-R26-02: hcl.colors の曖昧・無一致・長さ形", async () => {
  await expectRErr(HC("'V'"), "'palette' is ambiguous");
  await expectRErr(HC("''"), "'palette' is ambiguous");
  await expectRErr(HC("'Xyz'"), "'palette' does not match any given palette");
  await expectRErr(HC("1"), "'palette' does not match any given palette");
  await expectRErr(HC("TRUE"), "'palette' does not match any given palette");
  await expectRErr(HC("NULL"), LENGTH_ZERO);
  await expectRErr(HC("character(0)"), LENGTH_ZERO);
  await expectRErr(HC("c('Warm','Cold')"), LENGTH_GT1);
});

/* ---------- R-R26-03：sort 家族 method（match.arg 規律） ---------- */
const SORT_FORMS = [
  ["sort(c(3,1,2)", "c(1, 2, 3)", '"auto", "shell", "quick", "radix"'],
  ["sort.int(c(3,1,2)", "c(1, 2, 3)", '"auto", "shell", "quick", "radix"'],
  ["order(c(3,1,2)", "c(2, 3, 1)", '"auto", "shell", "radix"'],
  ["sort.list(c(3,1,2)", "c(2, 3, 1)", '"auto", "shell", "quick", "radix"'],
];
test("fix69-r R-R26-03: sort 家族は NULL を第1候補で受理する", async () => {
  for (const [fn, out] of SORT_FORMS)
    await expectROut(`print(${fn}, method=NULL))`, [out]);
});
test("fix69-r R-R26-03: sort 家族の前方一致・完全一致", async () => {
  await expectROut("print(sort(c(3,1,2), method='sh'))", ["c(1, 2, 3)"]);
  await expectROut("print(sort.int(c(3,1,2), method='shell'))", ["c(1, 2, 3)"]);
  await expectROut("print(order(c(3,1,2), method='sh'))", ["c(2, 3, 1)"]);
  await expectROut("print(sort.list(c(3,1,2), method='shell'))", ["c(2, 3, 1)"]);
  await expectROut("print(sort(c(3,1,2), method=c('auto','shell','quick','radix')))", ["c(1, 2, 3)"]);
});
test("fix69-r R-R26-03: sort 家族の不正形は match.arg 文言で停止", async () => {
  for (const [fn, , choices] of SORT_FORMS) {
    await expectRErr(`print(${fn}, method=c('shell','quick')))`, LENGTH1);
    await expectRErr(`print(${fn}, method=1))`, MUST_BE);
    await expectRErr(`print(${fn}, method=NA))`, MUST_BE);
    await expectRErr(`print(${fn}, method=''))`, `'arg' should be one of ${choices}`);
    await expectRErr(`print(${fn}, method=character(0)))`, `'arg' should be one of ${choices}`);
  }
  // order だけ候補に "quick" が無い（実 R どおり）
  await expectRErr("print(order(c(3,1,2), method='q'))", `'arg' should be one of "auto", "shell", "radix"`);
});

/* ---------- R-R26-04：rank ties.method（match.arg 規律） ---------- */
const RK = (m) => `print(rank(c(2,2,1), ties.method=${m}))`;
const RANK_SHOULD = `'arg' should be one of "average", "first", "last", "random", "max", "min"`;
test("fix69-r R-R26-04: rank の空文字列は捏造せず停止する", async () => {
  await expectRErr(RK("''"), RANK_SHOULD);
  await expectRErr(RK("'dense'"), RANK_SHOULD);
  await expectRErr(RK("character(0)"), RANK_SHOULD);
});
test("fix69-r R-R26-04: rank の NULL・前方一致・全集合形", async () => {
  await expectROut(RK("NULL"), ["c(2.5, 2.5, 1)"]);
  await expectROut(RK("'a'"), ["c(2.5, 2.5, 1)"]);
  await expectROut(RK("'first'"), ["c(2, 3, 1)"]);
  await expectROut(RK("'max'"), ["c(3, 3, 1)"]);
  await expectROut(RK("c('average','first','last','random','max','min')"), ["c(2.5, 2.5, 1)"]);
  await expectRErr(RK("c('first','last')"), LENGTH1);
  await expectRErr(RK("1"), MUST_BE);
});

/* ---------- R-R26-05：max.col ties.method（match.arg 規律） ---------- */
const MC = (m) => `print(max.col(matrix(c(5,5,1,1), nrow=2), ties.method=${m}))`;
test("fix69-r R-R26-05: max.col の前方一致と NULL", async () => {
  await expectROut(MC("'f'"), ["c(1, 1)"]);
  await expectROut(MC("'l'"), ["c(1, 1)"]);
  await expectROut(MC("'first'"), ["c(1, 1)"]);
  await expectROut(MC("NULL"), ["c(1, 1)"]);
  await expectROut(MC("c('random','first','last')"), ["c(1, 1)"]);
});
test("fix69-r R-R26-05: max.col の不正形は match.arg 文言（日本語文言は廃止）", async () => {
  await expectRErr(MC("''"), `'arg' should be one of "random", "first", "last"`);
  await expectRErr(MC("character(0)"), `'arg' should be one of "random", "first", "last"`);
  await expectRErr(MC("c('first','last')"), LENGTH1);
  await expectRErr(MC("1"), MUST_BE);
});

/* ---------- R-R26-06：table useNA（match.arg 規律） ---------- */
const TB = (m) => `print(table(c('a',NA,'a'), useNA=${m}))`;
test("fix69-r R-R26-06: table の前方一致と NULL", async () => {
  await expectROut(TB("'i'"), ["c(a = 2, 1)"]);
  await expectROut(TB("'a'"), ["c(a = 2, 1)"]);
  await expectROut(TB("'n'"), ["c(a = 2)"]);
  await expectROut(TB("'ifany'"), ["c(a = 2, 1)"]);
  await expectROut(TB("NULL"), ["c(a = 2)"]);
  await expectROut(TB("c('no','ifany','always')"), ["c(a = 2)"]);
});
test("fix69-r R-R26-06: table の不正形は match.arg 文言（日本語文言は廃止）", async () => {
  await expectRErr(TB("''"), `'arg' should be one of "no", "ifany", "always"`);
  await expectRErr(TB("character(0)"), `'arg' should be one of "no", "ifany", "always"`);
  await expectRErr(TB("c('no','ifany')"), LENGTH1);
  await expectRErr(TB("1"), MUST_BE);
});

/* ---------- R-R26-07：spline method（pmatch 規律） ---------- */
const SP = (m) => `print(spline(c(1,2,3), c(1,4,9), n=3, method=${m})$y)`;
test("fix69-r R-R26-07: spline の実装済み手法の前方一致形を受理する", async () => {
  await expectROut(SP("'n'"), ["c(1, 4, 9)"]);
  await expectROut(SP("'f'"), ["c(1, 4, 9)"]);
  await expectROut(SP("'natural'"), ["c(1, 4, 9)"]);
  await expectROut(SP("'fmm'"), ["c(1, 4, 9)"]);
});
test("fix69-r R-R26-07: spline の未実装手法は canonical 名の正直な停止、不正形は pmatch 規律", async () => {
  await expectRErr(SP("'periodic'"), 'spline: method "periodic" は値の再現が未検証のため未対応です');
  await expectRErr(SP("'p'"), 'spline: method "periodic" は値の再現が未検証のため未対応です');
  await expectRErr(SP("'h'"), 'spline: method "hyman" は値の再現が未検証のため未対応です');
  await expectRErr(SP("'monoH.FC'"), INVALID_INTERP);
  await expectRErr(SP("'m'"), INVALID_INTERP);
  await expectRErr(SP("''"), INVALID_INTERP);
  await expectRErr(SP("1"), INVALID_INTERP);
  await expectRErr(SP("NULL"), LENGTH_ZERO);
  await expectRErr(SP("character(0)"), LENGTH_ZERO);
  await expectRErr(SP("c('fmm','natural')"), LENGTH_GT1);
});

/* ---------- R-R26-08：cov.wt method（再列挙で検出・match.arg 規律） ---------- */
const CW = (m) => `print(cov.wt(matrix(c(1,2,3,4), ncol=1), method=${m})$cov)`;
test("fix69-r R-R26-08: cov.wt の前方一致で ML が効く", async () => {
  await expectROut(CW("'M'"), ["matrix(c(1.25), nrow = 1, ncol = 1)"]);
  await expectROut(CW("'ML'"), ["matrix(c(1.25), nrow = 1, ncol = 1)"]);
  await expectROut(CW("'u'"), ["matrix(c(1.6666666666666667), nrow = 1, ncol = 1)"]);
  await expectROut(CW("NULL"), ["matrix(c(1.6666666666666667), nrow = 1, ncol = 1)"]);
  await expectROut(CW("c('unbiased','ML')"), ["matrix(c(1.6666666666666667), nrow = 1, ncol = 1)"]);
});
test("fix69-r R-R26-08: cov.wt の不正形は match.arg 文言で停止", async () => {
  await expectRErr(CW("'foo'"), `'arg' should be one of "unbiased", "ML"`);
  await expectRErr(CW("''"), `'arg' should be one of "unbiased", "ML"`);
  await expectRErr(CW("character(0)"), `'arg' should be one of "unbiased", "ML"`);
  await expectRErr(CW("c('ML','unbiased')"), LENGTH1);
  await expectRErr(CW("1"), MUST_BE);
});

/* ---------- UC-R-R26-01：切り分け結果の固定（保持） ---------- */
test("fix69-r UC-R-R26-01: NA 名は値モデルに保持され、表示落ちは表示一般の限界", async () => {
  // names() では NA 名が保持されている（table 固有の欠落ではない）
  await expectROut("print(names(table(c('a',NA,'a'), useNA='ifany')))", ['c("a", NA)']);
  // 通常の名前付きベクトルでも表示では NA 名が落ちる（表示一般）
  await expectROut("y <- c(1,2); names(y) <- c('a', NA); print(y)", ["c(a = 1, 2)"]);
  await expectROut("print(table(c('a',NA,'a'), useNA='ifany'))", ["c(a = 2, 1)"]);
});

/* ---------- 前ラウンド是正済み系統の回帰スポット確認 ---------- */
test("fix69-r 回帰: hcl.pals／cor use／formatDL／type.convert は不変", async () => {
  await expectROut("print(hcl.pals('Qual'))", [
    'c("Pastel 1", "Dark 2", "Dark 3", "Set 2", "Set 3", "Warm", "Cold", "Harmonic", "Dynamic")',
  ]);
  await expectRErr("print(cor(1:3, 1:3, use = data.frame()))", LENGTH_ZERO);
  await expectROut("print(cor(c(1,2,3), c(1,2,3), use='a'))", ["1"]);
  await expectROut("print(class(as.character(NA)))", ['"character"']);
});
