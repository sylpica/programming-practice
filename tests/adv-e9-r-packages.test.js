import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { referenceAdvanced as refP11 } from "../js/types/r/reference-advanced-part11.js";
import { names as namesP11 } from "../js/types/r/names-advanced-part11.js";
import { advancedBuiltins } from "../js/types/r/functions-advanced.js";

// E9（R パッケージ追加、2026-11-19）テスト。報告書 docs/audit/EXP-E9-R-PACKAGES.md。
// part11 の宣言（674 項目・関数名 462 件）と実装（新規対応 26 関数）の固定、
// EXP2-X5 前提更新（2026-11-20）：class.ind が行列値モデルで対応化した
// ため part11 は対応 27・未対応 647（根拠は docs/audit/EXP2-X5.md）。
// および対応化した全関数の実 R 4.3.3 実測値との差分照合の要約を固定する。
// 期待値はすべて実 R 4.3.3（recommended パッケージ同梱）の実測
// （照合プローブ 125 件・全件一致。証跡は作業領域の probes-*.jsonl）。

const run = async (code, model) => {
  const d = getDefinition("r");
  return d.simulate(code, structuredClone(model ?? d.model.defaults));
};
const first = async (code, model) => {
  const r = await run(code, model);
  assert.equal(r.error, undefined, JSON.stringify(r.error));
  assert.equal(r.paths.length, 1, JSON.stringify(r));
  assert.equal(r.paths[0].error, undefined, JSON.stringify(r.paths[0].error));
  return r.paths[0];
};
const errOf = async (code, model) => {
  const r = await run(code, model);
  return [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
};
const errMatch = async (code, re, model) => {
  const errs = await errOf(code, model);
  assert.ok(errs.some((e) => re.test(e.message)), code + " -> " + JSON.stringify(errs));
};
const warnsOf = (p) => (p.trace || []).filter((t) => t.kind === "warning").map((t) => t.text);
const valOf = async (code, model) => {
  const p = await first(`v9 <- (${code})`, model);
  return p.vars["v9"];
};
const approx = (got, want, rel = 1e-9) => {
  assert.equal(typeof got, "number", `not a number: ${JSON.stringify(got)}`);
  const d = Math.abs(got - want) / Math.max(1, Math.abs(want));
  assert.ok(d <= rel, `got ${got}, want ${want} (rel ${d})`);
};
const approxVec = (got, want, rel = 1e-9) => {
  assert.ok(Array.isArray(got), `not a vector: ${JSON.stringify(got)}`);
  assert.equal(got.length, want.length);
  want.forEach((w, i) => approx(got[i], w, rel));
};

const X60 = "c(" + Array.from({ length: 60 }, (_, i) => String(Math.round((Math.sin(i + 1) * 10 + (i + 1) / 7) * 1e6) / 1e6)).join(", ") + ")";

// ============================================================
// 1. part11 の宣言マトリクス
// ============================================================
test("E9 part11：674項目・対応39・未対応635・未検証0、スキーマ契約", () => {
  assert.equal(refP11.length, 674);
  const count = (s) => refP11.filter((r) => r.status === s).length;
  // EXP3-Y1 前提更新：リスト値モデルで12件が対応化（27→39）。
  assert.equal(count("supported"), 39);
  assert.equal(count("unsupported"), 635);
  assert.equal(count("unverified"), 0);
  const ALLOWED = new Set(["name", "category", "syntax", "description", "example", "caution", "status", "returns", "source"]);
  const seen = new Set();
  for (const it of refP11) {
    for (const k of Object.keys(it)) assert.ok(ALLOWED.has(k), `${it.name}: field ${k}`);
    assert.ok(it.syntax.length > 0 && it.description.length > 0 && it.example.length > 0, it.name);
    assert.ok(!seen.has(it.name), `duplicate ${it.name}`);
    seen.add(it.name);
    // 未対応項目は理由を description に【未対応の理由】として埋め込む作法
    if (it.status === "unsupported") assert.ok(/【未対応の理由】.+ため/.test(it.description), it.name);
    if (it.status === "supported") assert.ok(advancedBuiltins.has(it.name), `${it.name} supported だがハンドラなし`);
  }
  const supportedNames = refP11.filter((r) => r.status === "supported").map((r) => r.name).sort();
  assert.deepEqual(supportedNames, [
    "bandwidth.nrd", "bcv", "bkfe", "class.ind", "corr", "dpih", "dpik", "expcov", "gaucov",
    "inv.logit", "logit", "lower.to.upper.tri.inds", "meanabsdev", "nclass.freq",
    "psi.bisquare", "psi.hampel", "psi.huber", "rational", "rnegbin", "sphercov",
    "theta.md", "theta.ml", "theta.mm", "ucv", "upper.to.lower.tri.inds",
    "var.linear", "width.SJ",
    // EXP3-Y1 前提更新：リスト値モデルで対応化した12件（実装は
    // functions-advanced-e11.js 側）。
    "as.fractions", "bs", "fractions", "is.fractions", "kde2d", "ns",
    "predict.bs", "predict.ns", "rpart.control", "spline.des",
    "splineDesign", "splitIndices",
  ].sort());
});

test("E9 names part11：462件・重複なし・全件が項目名に存在", () => {
  assert.equal(namesP11.length, 462);
  assert.equal(new Set(namesP11).size, 462);
  const itemNames = new Set(refP11.map((r) => r.name));
  for (const n of namesP11) assert.ok(itemNames.has(n), n);
});

// ============================================================
// 2. MASS：theta 推定（実測照合）
// ============================================================
test("E9 theta.ml/md/mm：実 R 実測値と一致", async () => {
  approx(await valOf("theta.ml(c(2, 3, 0, 5, 1), rep(2.2, 5))"), 4.8078558432315388, 1e-9);
  approx(await valOf("theta.md(c(2, 3, 0, 5, 1), rep(2.2, 5), dfr = 4)"), 1.4308827272067084, 1e-9);
  approx(await valOf("theta.mm(c(2, 3, 0, 5, 1), rep(2.2, 5), dfr = 4)"), 3.2266666666666679, 1e-9);
  // 反復上限：値と警告（実測：313.1420879317954、警告1件）
  const p = await first("v9 <- theta.ml(c(10, 2, 15, 7, 3, 20), c(8, 4, 12, 6, 5, 15))");
  approx(p.vars["v9"], 313.1420879317954, 1e-6);
  const w = warnsOf(p);
  assert.equal(w.length, 1);
  assert.ok(w[0].includes("iteration limit reached"), w[0]);
});

test("E9 theta.ml：SE 評価の副作用（limit=1 のエラー、負の info の NaN 警告）", async () => {
  await errMatch("theta.ml(c(2, 3, 0, 5, 1), rep(2.2, 5), limit = 1)", /object 'i' not found/);
  const p = await first("v9 <- theta.ml(c(2, 3, 0, 5, 1), rep(2.2, 5), n = 100)");
  approx(p.vars["v9"], 1460.0447560389489, 1e-6);
  const w = warnsOf(p);
  assert.equal(w.length, 2);
  assert.ok(w[0].includes("iteration limit reached"), w[0]);
  assert.ok(w[1].includes("NaNs produced"), w[1]);
});

// ============================================================
// 3. MASS：バンド幅選択（実測照合）
// ============================================================
test("E9 bcv/ucv/width.SJ：実 R 実測値と一致", async () => {
  approx(await valOf("bcv(c(1, 2, 3, 4, 5, 6, 7, 8))"), 7.3463542619269191, 1e-9);
  approx(await valOf("ucv(c(1, 2, 3, 4, 5, 6, 7, 8))"), 7.3634837569728457, 1e-9);
  approx(await valOf('width.SJ(c(1, 2, 3, 4, 5, 6, 7, 8), method = "dpi")'), 8.091488783773606, 1e-9);
  approx(await valOf(`width.SJ(${X60}, method = "dpi")`), 12.826233193093097, 1e-9);
  approx(await valOf("bandwidth.nrd(c(1, 2, 3, 4, 5, 10))"), 5.5280354171483124, 1e-9);
  assert.equal(await valOf("nclass.freq(c(1, 2, 3, 4, 5, 10))"), 2);
});

test("E9 バンド幅選択：境界エラーと NA の .C エラーを実 R 通りに再現", async () => {
  await errMatch("width.SJ(c(1, 2, 3, 4, 5, 6, 7, 8))", /no solution in the specified range of bandwidths/);
  await errMatch("bcv(c(1, 2, NA, 4))", /NA\/NaN\/Inf in foreign function call \(arg 4\)/);
  await errMatch("width.SJ(c(1, 2, NA, 4))", /NA\/NaN\/Inf in foreign function call \(arg 4\)/);
  // bcv(1:8) は実 R でも端点警告（minimum occurred at one end of the range）
  const p = await first("v9 <- bcv(c(1, 2, 3, 4, 5, 6, 7, 8))");
  const w = warnsOf(p);
  assert.equal(w.length, 1);
  assert.ok(w[0].includes("minimum occurred at one end of the range"), w[0]);
});

// ============================================================
// 4. MASS：psi 群・rational・rnegbin
// ============================================================
test("E9 psi 群・rational：実 R 実測値と一致", async () => {
  approxVec(await valOf("psi.huber(c(-10, -3, -1, -0.5, 0, 0.5, 1, 3, 10))"),
    [0.13450000000000001, 0.44833333333333331, 1, 1, 1, 1, 1, 0.44833333333333331, 0.13450000000000001], 1e-12);
  approxVec(await valOf("rational(c(0.5, 0.3333333, 0.125))"), [0.5, 0.33333333333333331, 0.125], 1e-12);
  approxVec(await valOf("rational(c(-1.5, 0, 1, 2.7182818, 3.14159265))"),
    [-1.5, 0, 1, 2.7182817182817183, 3.1415926499999896], 1e-12);
});

test("E9 rnegbin：引数検証と警告は実 R 通り、値は未知値", async () => {
  await errMatch("rnegbin(-1, theta = 2)", /invalid arguments/);
  await errMatch("rnegbin(3)", /'theta' must be specified/);
  const p = await first("v9 <- rnegbin(3, theta = 0)");
  const w = warnsOf(p);
  assert.equal(w.length, 1);
  assert.ok(w[0].includes("NAs produced"), w[0]);
  const v = p.vars["v9"];
  assert.ok(v !== null && typeof v === "object", "rnegbin は未知値を返すはず");
  const p2 = await first("v9 <- rnegbin(3, theta = -1)");
  assert.equal(warnsOf(p2).length, 2);
});

// ============================================================
// 5. KernSmooth：bkfe / dpih / dpik
// ============================================================
test("E9 bkfe/dpih/dpik：実 R 実測値と一致", async () => {
  approx(await valOf("bkfe(c(1, 2, 3, 4, 5, 6), 2, 0.5)"), -0.2198024431194277, 1e-9);
  approx(await valOf("bkfe(c(1, 2, 3, 4, 5, 6), 0, 0.8)"), 0.17812421354051103, 1e-9);
  approx(await valOf(`dpih(${X60})`), 6.6053256606490445, 1e-9);
  approx(await valOf(`dpih(${X60}, scalest = "iqr", level = 1)`), 7.5772104773266, 1e-9);
  approx(await valOf(`dpih(${X60}, scalest = "iqr")`), 7.1264020107296222, 1e-9);
  approx(await valOf(`dpik(${X60})`), 3.1212544664872661, 1e-9);
  await errMatch(`dpih(${X60}, level = 6)`, /Level should be between 0 and 5/);
  await errMatch("bkfe(c(1, 2, 3), 2, -0.5)", /'bandwidth' must be strictly positive/);
});

// ============================================================
// 6. spatial 共分散・boot 小物・cluster 小物
// ============================================================
test("E9 expcov/gaucov/sphercov：実 R 実測値と一致", async () => {
  approxVec(await valOf("expcov(c(0, 0.5, 1, 2), 1)"), [1, 0.60653065971263342, 0.36787944117144233, 0.1353352832366127], 1e-12);
  approxVec(await valOf("gaucov(c(0, 0.5, 1, 2), 1)"), [1, 0.77880078307140488, 0.36787944117144233, 0.018315638888734179], 1e-12);
  approxVec(await valOf("sphercov(c(0, 0.5, 1), 1)"), [1, 0.39100221895577059, 0], 1e-12);
  // r > d（D=2）は要素ごとに警告2件（sqrt と asin）— 実測どおり
  const p = await first("v9 <- sphercov(c(0.5, 2), 1)");
  assert.equal(warnsOf(p).length, 2);
  approxVec(p.vars["v9"], [0.39100221895577059, 0], 1e-12);
});

test("E9 logit/inv.logit/corr/var.linear：実 R 実測値と一致", async () => {
  approxVec(await valOf("logit(c(0.25, 0.5, 0.75))"), [-1.0986122886681098, 0, 1.0986122886681098], 1e-12);
  approxVec(await valOf("inv.logit(c(-1, 0, 1))"), [0.2689414213699951, 0.5, 0.7310585786300049], 1e-12);
  approx(await valOf("corr(data.frame(x = 1:5, y = c(2, 4, 5, 4, 6)))"), 0.85280286542244121, 1e-12);
  await errMatch("corr(c(1, 2, 3))", /invalid 'times' argument/);
  approx(await valOf("var.linear(c(1, 2, 3, 4), strata = c(2, 2, 5, 5))"), 7.5, 1e-12);
  approx(await valOf("meanabsdev(c(1, 2, 3, 4))"), 1, 1e-12);
});

test("E9 tri.inds：実 R の転写どおり（n=4 で両関数とも 1,2,4,3,5,6）", async () => {
  assert.deepEqual(await valOf("lower.to.upper.tri.inds(4)"), [1, 2, 4, 3, 5, 6]);
  assert.deepEqual(await valOf("upper.to.lower.tri.inds(4)"), [1, 2, 4, 3, 5, 6]);
  assert.deepEqual(await valOf("lower.to.upper.tri.inds(2)"), [1]);
  await errMatch("lower.to.upper.tri.inds(1)", /'n' must be >= 2/);
  await errMatch("upper.to.lower.tri.inds(1)", /'n' must be >= 2/);
});

// ============================================================
// 7. 未対応名の名前付き停止（サンプル）
// ============================================================
test("E9 未対応名は名前付き停止になる", async () => {
  for (const [code, name] of [
    // EXP3-Y1 前提更新：fractions は対応化したため、未対応の
    // mvrnorm へ差し替える。
    ["mvrnorm(1, 0, matrix(1))", "mvrnorm"],
    ["ginv(c(1, 2))", "ginv"],
    ["mle()", "mle"],
    ["lda(c(1, 2), c(1, 2))", "lda"],
    ["agnes(c(1, 2))", "agnes"],
    ["read.table('x')", "read.table"],
  ]) {
    const errs = await errOf(code);
    assert.ok(
      errs.some((e) => e.message === `このR関数は説明に対応していません：${name}`),
      `${code} -> ${JSON.stringify(errs)}`,
    );
  }
});
