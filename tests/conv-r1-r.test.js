// 収束判定ラウンド1・R レーン（CONV-R1-R）の回帰テスト。
// 期待値は全て実 R 4.3.3（apt r-base-core 4.3.3-2build2）の実測で固定した。
// 対象は3件の新規欠陥是正：
//  (1) %% / %/% の意味論（src/main/arithmetic.c の myfmod／myfloor の
//      LDOUBLE 二段階補正を含む。欠損優先順位・無限大・精度喪失警告）
//  (2) jitter の実効 amount が負／factor が NA の場合の NaN＋警告と、
//      factor の評価経路（amount 確定時は factor を評価しない）
//  (3) && / || の被演算子強制（長さ 2 以上は 'logical(1)' 強制エラー、
//      長さ 0 は NA 伝播）
// あわせて Constants 項目の対応化と、対応項目 example の単独実行可能性
// （stop はエラー自体が例示のため対象外）を固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { referenceAdvanced } from "../js/types/r/reference-advanced.js";
import { definition } from "../js/types/r/index.js";

const d = getDefinition("r");
const run = (code) => d.simulate(code, structuredClone(d.model.defaults));
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const valOf = async (code) => {
  const r = await run(`v <- (${code})`);
  assert.equal(errOf(r), null, code);
  const v = r.paths[0].vars.v;
  return Array.isArray(v) ? v : [v]; // スカラーは長さ1ベクトルとして扱う
};
const warnsOf = (r) =>
  (r.paths?.[0]?.trace ?? []).filter((t) => t.kind === "warning").map((t) => t.text);
const isNA = (v) => v != null && typeof v === "object" && v.kind === "NA";

test("CONV-R1-R: %% with infinite modulus follows R's sign rules", async () => {
  assert.deepEqual(await valOf("10 %% Inf"), [10]);
  assert.deepEqual(await valOf("-10 %% Inf"), ["Inf"]);
  assert.deepEqual(await valOf("10 %% -Inf"), ["-Inf"]);
  assert.deepEqual(await valOf("-10 %% -Inf"), [-10]);
  assert.deepEqual(await valOf("0 %% -Inf"), [0]);
  assert.deepEqual(await valOf("10 %% c(7, Inf)"), [3, 10]);
});

test("CONV-R1-R: %% / %/% missing-value precedence matches R", async () => {
  assert.deepEqual(await valOf("NA %% 0"), ["NaN"]); // y == 0 dominates NA
  assert.ok(isNA((await valOf("NA %% 3"))[0]));
  assert.ok(isNA((await valOf("NaN %% NA"))[0])); // y = NA dominates NaN
  assert.deepEqual(await valOf("NaN %/% NA"), ["NaN"]); // %/% keeps NaN over NA
  assert.ok(isNA((await valOf("5 %/% NA"))[0]));
  assert.ok(isNA((await valOf("NA %/% 0"))[0]));
});

test("CONV-R1-R: %/% with infinite divisor of opposite sign is -1", async () => {
  assert.deepEqual(await valOf("5 %/% -Inf"), [-1]);
  assert.deepEqual(await valOf("-5 %/% Inf"), [-1]);
  assert.deepEqual(await valOf("5 %/% Inf"), [0]);
  assert.deepEqual(await valOf("-5 %/% -Inf"), [0]);
});

test("CONV-R1-R: %% / %/% use R's two-step LDOUBLE correction", async () => {
  // 商が表現境界で切り上がるケース（素朴な floor 式では 0 と 10 になる）
  assert.deepEqual(await valOf("1 %% 0.1"), [0.09999999999999995]);
  assert.deepEqual(await valOf("1 %/% 0.1"), [9]);
  assert.deepEqual(await valOf("2 %/% 0.1"), [19]);
  assert.deepEqual(await valOf("1 %% 0.2"), [0.19999999999999996]);
  assert.deepEqual(await valOf("0.3 %% 0.1"), [0.09999999999999998]);
  assert.deepEqual(await valOf("0.3 %/% 0.1"), [2]);
  // tmp が ulp64 の半分未満の差でちょうど y に丸まり剰余が 0 になるケース
  assert.deepEqual(await valOf("-7.468671797527314e-16 %% 21665.56051078512"), [0]);
  assert.deepEqual(await valOf("-1e-16 %% 100"), [100]);
  // 巨大な被除数でも剰余が壊れない
  assert.deepEqual(await valOf("1.7976931348623157e308 %% 1e308"), [7.976931348623157e307]);
  assert.deepEqual(await valOf("1e17 %% 3"), [1]);
  assert.deepEqual(await valOf("1e17 %/% 3"), [33333333333333332]);
});

test("CONV-R1-R: %% warns once on probable complete loss of accuracy", async () => {
  const r = await run("v <- 1e19 %% 1");
  assert.equal(errOf(r), null);
  assert.deepEqual(warnsOf(r), [
    "剰余計算の精度が完全に失われた可能性があります（probable complete loss of accuracy in modulus）",
  ]);
  const r2 = await run("v <- 5e18 %% 1");
  assert.deepEqual(warnsOf(r2), []);
  const r3 = await run("v <- 1e19 %/% 1"); // %/% は警告しない
  assert.deepEqual(warnsOf(r3), []);
});

test("CONV-R1-R: jitter with negative effective amount gives NaN + warning", async () => {
  const r = await run("v <- jitter(c(1, 2), amount = -1)");
  assert.equal(errOf(r), null);
  assert.deepEqual(r.paths[0].vars.v, ["NaN", "NaN"]);
  assert.deepEqual(warnsOf(r), ["NAが生成されました（NAs produced）"]);
  const r2 = await run("v <- jitter(c(1, NA, 3), amount = -1)");
  const v2 = r2.paths[0].vars.v;
  assert.equal(v2[0], "NaN");
  assert.ok(isNA(v2[1])); // NA 要素は NA のまま
  assert.equal(v2[2], "NaN");
  const r3 = await run("v <- jitter(c(1, 2, 4), factor = -1)");
  assert.deepEqual(r3.paths[0].vars.v, ["NaN", "NaN", "NaN"]);
  assert.deepEqual(warnsOf(r3), ["NAが生成されました（NAs produced）"]);
  const r4 = await run("v <- jitter(c(1, 2), factor = NA)");
  assert.deepEqual(r4.paths[0].vars.v, ["NaN", "NaN"]);
  assert.deepEqual(warnsOf(r4), ["NAが生成されました（NAs produced）"]);
});

test("CONV-R1-R: jitter factor is only evaluated on the paths R uses it", async () => {
  const r = await run('v <- jitter(c(1, 2), factor = "a")');
  assert.equal(errOf(r), "non-numeric argument to binary operator");
  // amount が 0 でない値に確定すれば factor は評価されず通常どおり未確定値
  const r2 = await run('v <- jitter(c(1, 2), factor = "a", amount = 5)');
  assert.equal(errOf(r2), null);
  assert.equal(r2.paths[0].vars.v?.kind, "unknown");
  // 決定的ケースは従来どおり x そのもの
  assert.deepEqual(await valOf("jitter(c(1, 2), amount = 0, factor = 0)"), [1, 2]);
  assert.deepEqual(await valOf("jitter(c(1, 2), factor = 0)"), [1, 2]);
});

test("CONV-R1-R: && and || coerce operands as R 4.3.3 does", async () => {
  const e1 = await run("v <- c(TRUE, FALSE) && TRUE");
  assert.equal(errOf(e1), "'length = 2' in coercion to 'logical(1)'");
  const e2 = await run("v <- TRUE && c(TRUE, FALSE)");
  assert.equal(errOf(e2), "'length = 2' in coercion to 'logical(1)'");
  const e3 = await run("v <- c(TRUE, FALSE) || FALSE");
  assert.equal(errOf(e3), "'length = 2' in coercion to 'logical(1)'");
  // 短絡が先に決まれば右辺の長さは検査されない
  assert.deepEqual(await valOf("FALSE && c(TRUE, FALSE)"), [false]);
  assert.deepEqual(await valOf("TRUE || c(TRUE, FALSE)"), [true]);
  // 長さ 0 の被演算子はエラーでなく NA として伝播する
  assert.ok(isNA((await valOf("logical(0) && TRUE"))[0]));
  assert.ok(isNA((await valOf("TRUE && logical(0)"))[0]));
  assert.deepEqual(await valOf("logical(0) && FALSE"), [false]);
  assert.deepEqual(await valOf("TRUE || logical(0)"), [true]);
});

test("CONV-R1-R: Constants item is supported (E6 constants resolve)", async () => {
  const item = referenceAdvanced.find((i) => i.name === "Constants");
  assert.equal(item.status, "supported");
  assert.ok(!item.description.includes("未対応の理由"));
  assert.deepEqual(await valOf("pi"), [Math.PI]);
  assert.equal((await valOf("letters")).length, 26);
  assert.equal((await valOf("LETTERS"))[25], "Z");
  assert.equal((await valOf("month.abb"))[0], "Jan");
  assert.equal((await valOf("month.name"))[11], "December");
});

test("CONV-R1-R: every supported item's example runs standalone (except stop)", async () => {
  const items = [
    ...definition.reference.map((i) => ({ ...i, status: i.supported ? "supported" : "unsupported" })),
    ...referenceAdvanced,
  ];
  const bad = [];
  for (const it of items) {
    if (it.status !== "supported" || typeof it.example !== "string" || !it.example.trim()) continue;
    if (it.name === "stop") continue; // 例自体がエラーの実演
    const r = await run(it.example);
    if (errOf(r)) bad.push(`${it.name}: ${errOf(r)}`);
  }
  assert.deepEqual(bad, []);
});
