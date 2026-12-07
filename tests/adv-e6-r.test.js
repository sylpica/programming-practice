import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// 高度モード E6（R 未対応の対応化：定数・小物関数・整形・数値移植）。
// 期待値は実 R 4.3.3（.deb 直接展開で復旧した 4.3.3-2build2）の実測から
// 導いた。数値移植（Bessel／Tukey／Smirnov）は密グリッド（2,264要素）で
// 全件照合済みで、ここには代表値を置く。照合の詳細は
// docs/audit/EXP-E6-R.md を参照。
// F-01 分類：典型／境界／異常／組み合わせを各節に含む。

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
const outputs = (p) => p.outputs.map((o) => o.text);
const outIs = async (code, expected, model) => {
  const p = await first(code, model);
  assert.deepEqual(outputs(p), expected, code);
};
const errMatch = async (code, re, model) => {
  const errs = await errOf(code, model);
  assert.ok(
    errs.some((e) => re.test(e.message)),
    code + " -> " + JSON.stringify(errs),
  );
};
const warnsOf = (p) =>
  (p.trace || []).filter((t) => t.kind === "warning").map((t) => t.text);
// 代入した変数の生値（数値照合用）
const valOf = async (expr) => {
  const p = await first(`v <- (${expr})`);
  return p.vars.v;
};
const numClose = async (expr, expected, tol) => {
  const v = await valOf(expr);
  const els = Array.isArray(v) ? v : [v];
  assert.equal(els.length, expected.length, expr);
  els.forEach((el, i) => {
    const e = expected[i];
    if (e === "NA") {
      assert.ok(el && typeof el === "object" && el.kind === "NA", `${expr}[${i}]`);
    } else if (typeof e === "number" && !Number.isFinite(e)) {
      // 非有限数はエンジン規約で文字列保持される
      assert.equal(el, e === Infinity ? "Inf" : e === -Infinity ? "-Inf" : "NaN", `${expr}[${i}]`);
    } else {
      assert.ok(
        typeof el === "number" && Math.abs(el - e) <= tol * Math.max(1, Math.abs(e)),
        `${expr}[${i}]: ${el} != ${e}`,
      );
    }
  });
};

// ============================================================
// 1. 小物関数（invisible／flush.console／stop／jitter）
// ============================================================
test("e6: invisible／flush.console", async () => {
  await numClose("invisible(42)", [42], 0);
  await outIs("x <- invisible(5); print(x)", ["5"]);
  await errMatch("invisible(1, 2)", /2 arguments passed to 'invisible' which requires 1/);
  assert.equal(await valOf("flush.console()"), null);
  await errMatch("flush.console(1)", /unused argument \(1\)/);
});

test("e6: stop（メッセージ連結は実 R の .makeMessage と同じ）", async () => {
  await errMatch("stop('boom')", /^boom$/);
  await errMatch("stop('a', 1, 'b')", /^a1b$/);
  await errMatch("stop(c('x', 'y'))", /^xy$/);
  await errMatch("stop(NA)", /^NA$/);
  await errMatch("stop(TRUE)", /^TRUE$/);
  await errMatch("stop(1.5)", /^1\.5$/);
  await errMatch("stop(data.frame(a = 1, b = 2))", /^12$/);
  await errMatch("stop('x', bogus = 1)", /^x1$/);
});

test("e6: jitter（検証は実 R 順、決定的ケースのみ値を返す）", async () => {
  await numClose("jitter(c(1, 2, 3), factor = 0)", [1, 2, 3], 0);
  await numClose("jitter(numeric(0))", [], 0);
  await errMatch("jitter('a')", /'x' must be numeric/);
  await errMatch("jitter(c(1, 2), amount = c(1, 2))", /the condition has length > 1/);
  await errMatch("jitter(c(1, 2), amount = 'a')", /invalid argument to unary operator/);
  // 通常ケースは乱数依存のため未知値になる（高度層の乱数系規約）
  const p = await first("v <- jitter(c(1, 2, 3))");
  assert.equal(p.vars.v?.kind, "unknown");
});

// ============================================================
// 2. 整形（format.pval／formatDL）
// ============================================================
test("e6: format.pval（実 R の整形と完全一致）", async () => {
  await outIs("print(format.pval(0.03))", ["c(\"0.03\")"]);
  await outIs("print(format.pval(c(0.05, 12)))", ["c(\" 0.05\", \"12.00\")"]);
  await outIs("print(format.pval(1e-9))", ["c(\"1e-09\")"]);
  await outIs("print(format.pval(1e-17))", ["c(\"< 2.22e-16\")"]);
  await outIs("print(format.pval(c(0.2, 0.0001, NA)))", ["c(\"2e-01\", \"1e-04\", \"NA\")"]);
  await outIs("print(format.pval(0.05, digits = 2))", ["c(\"0.05\")"]);
  await outIs("print(format.pval(0.05, eps = 0.01))", ["c(\"0.05\")"]);
  await outIs("print(format.pval(0.0009, digits = 1))", ["c(\"9e-04\")"]);
  await errMatch("format.pval('a')", /non-numeric argument to mathematical function/);
});

test("e6: formatDL（table／list 両スタイル）", async () => {
  await outIs("print(formatDL(c('a', 'bb'), c('x', 'y')))", [
    "c(\"a                       x\", \"bb                      y\")",
  ]);
  await outIs("print(formatDL(c(alpha = 'one', beta = 'two')))", [
    "c(\"alpha                   one\", \"beta                    two\")",
  ]);
  await outIs("print(formatDL(c(alpha = 'first item', beta = 'second item here'), style = 'list'))", [
    "c(\"alpha: first item\", \"beta: second item here\")",
  ]);
  await outIs("print(formatDL(character(0), character(0)))", ["c()"]);
  await errMatch("formatDL(c('a'), c('x', 'y'))", /'x' and 'y' must have the same length/);
});

// ============================================================
// 3. all.equal（numeric／character／論理／NULL／df）
// ============================================================
test("e6: all.equal 基本", async () => {
  assert.equal(await valOf("all.equal(1, 1)"), true);
  assert.deepEqual(await valOf("all.equal(1, 2)"), ["Mean relative difference: 1"]);
  assert.deepEqual(await valOf("all.equal(100, 101)"), ["Mean relative difference: 0.01"]);
  assert.deepEqual(await valOf("all.equal(c(1, 2), c(1, 3))"), ["Mean relative difference: 0.5"]);
  assert.deepEqual(await valOf("all.equal(c(1, 2), c(1, 2, 3))"), ["Numeric: lengths (2, 3) differ"]);
  assert.equal(await valOf("all.equal('a', 'a')"), true);
  assert.deepEqual(await valOf("all.equal('a', 'b')"), ["1 string mismatch"]);
  assert.deepEqual(await valOf("all.equal(TRUE, 1)"), [
    "Modes: logical, numeric",
    "target is logical, current is numeric",
  ]);
  assert.deepEqual(await valOf("all.equal(NULL, 1)"), ["target is NULL, current is numeric"]);
  assert.equal(await valOf("all.equal(NULL, NULL)"), true);
  assert.equal(await valOf("all.equal(1, 1 + 1e-9)"), true);
  // 名前属性の比較と check.attributes = FALSE での回避
  assert.deepEqual(await valOf("all.equal(c(a = 1, b = 2), c(1, 2))"), ["names for target but not for current"]);
  assert.equal(await valOf("all.equal(c(a = 1, b = 2), c(1, 2), check.attributes = FALSE)"), true);
  // tolerance／scale の検証は numeric 法でのみ、実測文言で
  await errMatch("all.equal(1, 2, tolerance = 'a')", /'tolerance' should be numeric/);
  await errMatch("all.equal(1, 2, tolerance = c(1, 2))", /length\(tolerance\) == 1L is not TRUE/);
  await errMatch("all.equal(1, 2, scale = 'a')", /'scale' should be numeric or NULL/);
  await errMatch("all.equal(1, 2, scale = -1)", /all\(scale > 0\) is not TRUE/);
  assert.equal(await valOf("all.equal('a', 'b', tolerance = 'x')").then((v) => v[0]), "1 string mismatch");
  // データフレーム（list 法）
  assert.equal(await valOf("all.equal(data.frame(a = 1:2, b = 3:4), data.frame(a = 1:2, b = 3:4))"), true);
  assert.deepEqual(await valOf("all.equal(data.frame(a = 1:2, b = 3:4), data.frame(a = 1:2, b = c(3, 5)))"), [
    "Component \"b\": Mean relative difference: 0.25",
  ]);
});

// ============================================================
// 4. na.contiguous／droplevels／case.names／variable.names
// ============================================================
test("e6: na.contiguous／droplevels／case.names／variable.names", async () => {
  await numClose("na.contiguous(c(1, NA, 2, 3, NA, 4))", [2, 3], 0);
  await numClose("na.contiguous(c(NA, NA, 1))", [1], 0);
  await errMatch("na.contiguous(c(NA, NA))", /all times contain an NA/);
  await errMatch("na.contiguous(data.frame(a = 1:2))", /invalid time series parameters specified/);
  const named = await first("v <- na.contiguous(c(a = 1, b = NA, c = 2, d = 3))");
  assert.deepEqual(named.vars.v.names, ["c", "d"]);
  const dl = await first("v <- droplevels(data.frame(a = 1:2, b = 3:4))");
  assert.equal(dl.vars.v?.kind, "data.frame");
  await errMatch("droplevels(1:3)", /no applicable method for 'droplevels' applied to an object of class "c\('double', 'numeric'\)"/);
  await errMatch("droplevels('a')", /no applicable method for 'droplevels' applied to an object of class "character"/);
  assert.deepEqual(await valOf("case.names(data.frame(a = 1:3, b = 4:6))"), ["1", "2", "3"]);
  assert.equal(await valOf("case.names(c(1, 2))"), null);
  assert.deepEqual(await valOf("variable.names(data.frame(a = 1:2, bb = 3:4))"), ["a", "bb"]);
  assert.equal(await valOf("variable.names(1:3)"), null);
});

// ============================================================
// 5. Bessel（nmath 移植、代表値）
// ============================================================
test("e6: besselJ／besselY", async () => {
  await numClose("besselJ(1.5, 2)", [0.23208767214421472], 1e-13);
  await numClose("besselJ(0, 0)", [1], 0);
  await numClose("besselJ(10, 5)", [-0.23406152818679363], 1e-13);
  await numClose("besselJ(0.5, -1.5)", [-2.5214655504213379], 1e-13);
  await numClose("besselY(2, 1)", [-0.10703243154093756], 1e-13);
  await numClose("besselY(1, 0)", [0.088256964215676942], 1e-13);
  await numClose("besselY(5, 2.5)", [0.29437237496179253], 1e-13);
  await numClose("besselY(0, 0)", [-Infinity], 0);
  await numClose("besselJ(Inf, 1)", [0], 0);
  const p = await first("v <- besselJ(-1, 1)");
  assert.deepEqual(warnsOf(p), [
    "value out of range in 'bessel_j'",
    "NaNが生成されました（NaNs produced）",
  ]);
  await errMatch("besselJ('a', 1)", /non-numeric argument to mathematical function/);
  // nu が大きすぎる場合は NaN＋警告（実 R 実測）
  const big = await first("v <- besselJ(1, 2e7)");
  assert.equal(big.vars.v[0], "NaN");
  assert.deepEqual(warnsOf(big), [
    "besselJ(x, nu): nu=2e+07 too large for bessel_j() algorithm",
    "NaNが生成されました（NaNs produced）",
  ]);
});

test("e6: besselI／besselK", async () => {
  await numClose("besselI(1, 0)", [1.2660658777520082], 1e-13);
  await numClose("besselI(2, 1.5)", [1.0994731886331093], 1e-13);
  await numClose("besselI(0, 0)", [1], 0);
  await numClose("besselI(0, 0.5)", [0], 0);
  await numClose("besselI(800, 1)", [Infinity], 0);
  await numClose("besselI(800, 1, TRUE)", [0.014098125406526987], 1e-13);
  await numClose("besselK(1, 0)", [0.42102443824070834], 1e-13);
  await numClose("besselK(2, 1)", [0.13986588181652246], 1e-13);
  await numClose("besselK(0.5, -2.5)", [20.425904466498487], 1e-13);
  await numClose("besselK(0, 1)", [Infinity], 0);
  await numClose("besselK(1e-300, 0)", [690.8914594138721], 1e-12);
});

// ============================================================
// 6. Tukey（ptukey／qtukey）
// ============================================================
test("e6: ptukey／qtukey", async () => {
  await numClose("ptukey(3, 5, 10)", [0.71701345201552802], 1e-9);
  await numClose("ptukey(2, 3, 20, nranges = 2)", [0.43168816740048538], 1e-9);
  await numClose("qtukey(0.95, 5, 10)", [4.6542930755433387], 1e-7);
  await numClose("qtukey(0.5, 10, Inf)", [3.0242015683850489], 1e-7);
  await numClose("ptukey(qtukey(0.9, 4, 12), 4, 12)", [0.9], 1e-6);
  await numClose("ptukey(c(1, 2, 3), 5, 10)", [0.049826003305562562, 0.36691773747042844, 0.71701345201552802], 1e-9);
});

// ============================================================
// 7. Smirnov（psmirnov／qsmirnov）
// ============================================================
test("e6: psmirnov／qsmirnov", async () => {
  await numClose("psmirnov(0.3, c(10, 12))", [0.37029224645323711], 1e-12);
  await numClose("psmirnov(0.5, c(3, 4), two.sided = FALSE)", [0.65714285714285714], 1e-12);
  await numClose(
    "psmirnov(0.5, c(3, 4), z = c(0.1, 0.2, 0.2, 0.5, 0.7, 0.7, 0.9))",
    [0.77142857142857146],
    1e-12,
  );
  await numClose("psmirnov(0.5, c(3, 4), exact = FALSE)", [0.21523019405574434], 1e-12);
  await numClose("qsmirnov(0.95, c(10, 12))", [0.55000000000000004], 1e-12);
  await numClose("qsmirnov(0.5, c(3, 4))", [0.66666666666666663], 1e-12);
  await numClose("psmirnov(2, c(3, 4))", ["NA"], 0);
  await errMatch("psmirnov(0.5, 3)", /argument 'sizes' must be a vector of length 2/);
  await errMatch("psmirnov(0.5, c(3, 4), alternative = 'greater')", /unused argument/);
  await errMatch("qsmirnov(NULL, c(3, 4))", /値モデルで表現できないため未対応/);
  // simulate は乱数依存のため未知値
  const s = await first("v <- psmirnov(0.5, c(3, 4), simulate = TRUE)");
  assert.equal(s.vars.v?.kind, "unknown");
  // log.p で厳密確率 0 を含むと実 R はモンテカルロへ切り替える：
  // 警告のうえ全体が未知値になる
  const lp = await first("v <- psmirnov(c(0.1, 0.5), c(3, 4), log.p = TRUE)");
  assert.equal(lp.vars.v?.kind, "unknown");
  assert.deepEqual(warnsOf(lp), [
    "computation of exact probability failed, returning Monte Carlo approximation",
  ]);
  // 相異なる値を含む短い z は実 R で未定義動作のため名指し停止
  await errMatch(
    "psmirnov(0.5, c(3, 4), z = c(0.1, 0.2, 0.3))",
    /未定義動作になるため未対応/,
  );
});
