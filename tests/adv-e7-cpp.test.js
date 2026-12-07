// 拡張ブロックE7（C++ 高度差分の未対応4,627件の対応化）の回帰テスト。
// 期待値はすべて g++ 13.3.0（-std=c++20）の実コンパイル・実走と照合済み
// （照合の詳細は docs/audit/EXP-E7-CPP.md）。対応化は244件：
// 特殊関数75／cmath f・l 変種100／expm1・log1p・fma・lerp／gcd・lcm・
// midpoint／cmp_* 6／std::format・formatted_size／ストリームマニピュ
// レータ30／std::ranges 主要21／exclusive_scan・inclusive_scan。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getDefinition } from "../js/types/registry.js";

const run = async (code) => {
  const d = getDefinition("cpp");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const cpp = (body) =>
  `#include <iostream>\n#include <iomanip>\n#include <string>\n#include <vector>\n#include <array>\n#include <algorithm>\n#include <ranges>\n#include <numeric>\n#include <utility>\n#include <cmath>\n#include <format>\n#include <complex>\nint main() {\n${body}\n return 0;\n}`;
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text));
const expectOut = async (body, expected) => {
  const r = await run(cpp(body));
  assert.deepEqual(errors(r), [], `${body} -> errors`);
  assert.deepEqual(outputs(r), expected, body);
};
const expectErr = async (body, pattern) => {
  const r = await run(cpp(body));
  const es = errors(r);
  assert.ok(es.some((e) => pattern.test(e)), `${body} -> ${JSON.stringify(es)}`);
};

/* ---------------- 特殊関数（第1群） ---------------- */
test("adv-e7 特殊関数: 基本値（g++ 照合済み表示）", async () => {
  await expectOut(`std::cout << std::erf(0.5) << " " << std::erfc(0.5) << " " << std::tgamma(5.0) << " " << std::lgamma(5.0);`, [["0.5205 0.4795 24 3.17805"]]);
  await expectOut(`std::cout << std::beta(2.0, 3.0) << " " << std::legendre(2, 0.5) << " " << std::assoc_legendre(2, 2, 0.5);`, [["0.0833333 -0.125 2.25"]]);
  await expectOut(`std::cout << std::comp_ellint_1(0.5) << " " << std::comp_ellint_2(0.5) << " " << std::ellint_1(0.5, 1.0);`, [["1.68575 1.46746 1.03736"]]);
  await expectOut(`std::cout << std::cyl_bessel_j(1.0, 2.0) << " " << std::cyl_neumann(0.0, 1.0) << " " << std::cyl_bessel_k(1.0, 2.0);`, [["0.576725 0.088257 0.139866"]]);
  await expectOut(`std::cout << std::expint(1.0) << " " << std::riemann_zeta(2.0) << " " << std::hermite(3, 0.5) << " " << std::laguerre(2, 0.5);`, [["1.89512 1.64493 -5 0.125"]]);
  await expectOut(`std::cout << std::sph_bessel(1, 2.0) << " " << std::sph_legendre(2, 1, 0.3);`, [["0.435398 -0.218107"]]);
});

test("adv-e7 特殊関数: f/l 変種と裁定済みの振る舞い", async () => {
  await expectOut(`std::cout << std::erff(0.5f) << " " << std::tgammaf(5.0f) << " " << std::lgammal(5.0);`, [["0.5205 24 3.17805"]]);
  await expectOut(`double r = std::assoc_legendrel(2, 2, 0.5); std::cout << r;`, [["2.25"]]);
  // libstdc++ は domain_error を投げる領域（アプリも名指しで停止する）。
  await expectErr(`std::cout << std::comp_ellint_3(0.5, 3.0);`, /domain_error/);
  await expectErr(`std::cout << std::ellint_3(0.5, 5.0, 0.5);`, /主値が必要な領域は未対応/);
  // laguerre の x<0 は標準の多項式値を返す（libstdc++ との裁定済み相違）。
  await expectOut(`std::cout << std::laguerre(2, -1.0);`, [["3.5"]]);
});

test("adv-e7 cmath 変種・新規: expm1/log1p/fma/lerp", async () => {
  await expectOut(`std::cout << std::expm1(1.0) << " " << std::log1p(1.0) << " " << std::expm1f(1.0f);`, [["1.71828 0.693147 1.71828"]]);
  await expectOut(`std::cout << std::fma(1.5, 2.5, 0.25) << " " << std::fma(1e16, 1e16, -1e32);`, [["4 -5.36616e+15"]]);
  await expectOut(`std::cout << std::lerp(0.0, 10.0, 0.25) << " " << std::lerp(0.0, 10.0, 2.0);`, [["2.5 20"]]);
  await expectOut(`std::cout << std::acosf(0.5f) << " " << std::log1pl(1.0) << " " << std::scalblnf(1.5f, 3);`, [["1.0472 0.693147 12"]]);
  // ポインタ出力引数の3系は未対応のまま（理由具体化済み）。
  await expectErr(`double ip; std::cout << std::modf(2.5, &ip);`, /説明に対応していません/);
});

test("adv-e7 gcd/lcm/midpoint/cmp_*", async () => {
  await expectOut(`std::cout << std::gcd(24, 36) << " " << std::lcm(4, 6) << " " << std::gcd(-24, 36);`, [["12 12 12"]]);
  await expectOut(`std::cout << std::midpoint(10, 20) << " " << std::midpoint(0.1, 0.2);`, [["15 0.15"]]);
  await expectOut(`std::cout << std::cmp_equal(-1, 4294967295u) << std::cmp_less(-1, 1u) << std::cmp_greater(2u, -1);`, [["011"]]);
});

/* ---------------- std::format（第2群） ---------------- */
test("adv-e7 std::format: 基本と書式指定（g++ 照合済み）", async () => {
  await expectOut(`std::cout << std::format("{}-{}-{}", 1, 2.5, "x");`, [["1-2.5-x"]]);
  await expectOut(`std::cout << std::format("{:>8}|{:<8}|{:^8}|{:*>8}", 42, 42, 42, 42);`, [["      42|42      |   42   |******42"]]);
  await expectOut(`std::cout << std::format("{:+}|{: }|{:05}|{:#x}|{:#b}|{:o}", 42, 42, -42, 255, 5, 64);`, [["+42| 42|-0042|0xff|0b101|100"]]);
  await expectOut(`std::cout << std::format("{:.2f}|{:e}|{:a}|{:G}", 3.14159, 12345.678, 1.5, 123456789.0);`, [["3.14|1.234568e+04|1.8p+0|1.23457E+08"]]);
  await expectOut(`std::cout << std::format("{}", 100000.0) << "|" << std::format("{}", 9223372036854775808.0) << "|" << std::format("{:#}", 123.0);`, [["1e+05|9223372036854775808|123."]]);
  await expectOut(`std::cout << std::format("{:{}}", 42, 6) << "|" << std::formatted_size("{}", 42) << "|" << std::format("{:.0f}", 2.5);`, [["    42|2|2"]]);
  await expectOut(`std::string s = std::format("{} {}", "abc", 42); std::cout << s;`, [["abc 42"]]);
});

test("adv-e7 std::format: 書式エラーは format_error で停止", async () => {
  await expectErr(`std::cout << std::format("{:d}", 1.5);`, /format_error/);
  await expectErr(`std::cout << std::format("{1}", 42);`, /format_error/);
  await expectErr(`std::cout << std::format("{} {0}", 42);`, /format_error/);
  await expectErr(`std::cout << std::format("{:=8}", 42);`, /format_error/);
});

/* ---------------- マニピュレータ（第3群） ---------------- */
test("adv-e7 マニピュレータ: 基数・浮動小数点・幅（g++ 照合済み）", async () => {
  await expectOut(`std::cout << std::hex << 255 << " " << -1 << " " << std::dec << 255;`, [["ff ffffffff 255"]]);
  await expectOut(`std::cout << std::showbase << std::hex << 255 << " " << std::uppercase << 255 << " " << std::oct << 64;`, [["0xff 0XFF 0100"]]);
  await expectOut(`std::cout << std::boolalpha << true << " " << false << std::noboolalpha << " " << true;`, [["true false 1"]]);
  await expectOut(`std::cout << std::fixed << std::setprecision(2) << 3.14159 << " " << std::scientific << 12345.678;`, [["3.14 1.23e+04"]]);
  await expectOut(`std::cout << std::setw(8) << 42 << "|" << std::left << std::setw(8) << 42 << "|" << std::setfill('*') << std::setw(6) << -42;`, [["      42|42      |-42***"]]);
  await expectOut(`std::cout << std::internal << std::setw(8) << -42 << " " << std::showpos << 42;`, [["-     42 +42"]]);
  await expectOut(`std::cout << std::hexfloat << 1.5 << " " << std::defaultfloat << std::setprecision(3) << 3.14159;`, [["0x1.8p+0 3.14"]]);
  await expectOut(`std::string s = "a \\"b\\""; std::cout << std::quoted(s);`, [["\"a \\\"b\\\"\""]]);
  await expectOut(`std::cout << std::setbase(16) << 255 << " " << std::setbase(8) << 64;`, [["ff 100"]]);
});

test("adv-e7 マニピュレータ: 状態は後続の文にも残り、既定表示は不変", async () => {
  await expectOut(`std::cout << std::hex; std::cout << 255;`, [["", "ff"]]);
  await expectOut(`double x = 0.1; std::cout << x << " " << 999999.5;`, [["0.1 1.00000e+6"]]);
  await expectOut(`int hex = 5; std::cout << hex;`, [["5"]]);
});

/* ---------------- ranges（第4群） ---------------- */
test("adv-e7 ranges: 変更系と検索系（g++ 照合済み）", async () => {
  await expectOut(`std::vector<int> v = {3, 1, 2, 2}; std::ranges::sort(v); std::cout << v[0] << v[1] << v[2] << v[3];`, [["1223"]]);
  await expectOut(`std::vector<int> v = {3, 1, 2}; auto it = std::ranges::find(v, 1); std::cout << *it << (it - v.begin());`, [["11"]]);
  await expectOut(`std::vector<int> v = {3, 1, 2, 2}; std::cout << std::ranges::count(v, 2) << *std::ranges::min_element(v) << *std::ranges::max_element(v) << std::ranges::min(v) << std::ranges::max(v);`, [["21313"]]);
  await expectOut(`std::vector<int> v = {1, 2, 2, 2, 3}; std::cout << (std::ranges::lower_bound(v, 2) - v.begin()) << (std::ranges::upper_bound(v, 2) - v.begin()) << std::ranges::binary_search(v, 3) << std::ranges::is_sorted(v);`, [["1411"]]);
  await expectOut(`std::vector<int> a = {1, 2, 3}; std::vector<int> b = {3, 2, 1}; std::cout << std::ranges::equal(a, a) << std::ranges::is_permutation(a, b);`, [["11"]]);
  await expectOut(`std::string s = "cab"; std::ranges::sort(s); std::cout << s << std::ranges::min(s);`, [["abca"]]);
  await expectOut(`std::vector<int> v = {5, 3, 8, 1, 9, 2}; std::ranges::nth_element(v, v.begin() + 2); std::vector<int> s = v; std::ranges::sort(s); std::cout << (v[2] == s[2]);`, [["1"]]);
  await expectOut(`std::vector<int> v = {5, 3, 8, 1, 9, 2}; std::ranges::partial_sort(v, v.begin() + 3); std::cout << v[0] << v[1] << v[2];`, [["123"]]);
  // 述語形は名指しで停止する。
  await expectErr(`std::vector<int> v = {3, 1, 2}; std::ranges::sort(v, std::greater<int>());`, /未対応/);
});

test("adv-e7 scan: exclusive_scan/inclusive_scan", async () => {
  await expectOut(
    `std::vector<int> v = {1, 2, 3, 4}; std::vector<int> o(4); std::vector<int> o2(4); std::exclusive_scan(v.begin(), v.end(), o.begin(), 10); std::inclusive_scan(v.begin(), v.end(), o2.begin()); for (int i = 0; i < 4; i++) std::cout << o[i] << " "; std::cout << "| "; for (int i = 0; i < 4; i++) std::cout << o2[i] << " ";`,
    [["10 ", "11 ", "13 ", "16 ", "| ", "1 ", "3 ", "6 ", "10 "]],
  );
});

/* ---------------- 対応化した全項目の example 実走（C-12 角度） ---------------- */
test("adv-e7 対応化244件の example がすべて実行できる", async () => {
  const plan = JSON.parse(readFileSync(new URL("../docs/audit/EXP-E7-flip-plan.json", import.meta.url), "utf8"));
  const names = new Set(plan.map((f) => f.name));
  names.add("std::ends");
  const items = new Map();
  for (let p = 1; p <= 8; p++) {
    const mod = await import(`../js/types/cpp/reference-advanced-part${p}.js`);
    for (const it of mod.referenceAdvanced) if (names.has(it.name)) items.set(it.name, it);
  }
  assert.equal(items.size, names.size);
  for (const [name, it] of items) {
    assert.equal(it.status, "supported", name);
    const r = await run(cpp(it.example));
    assert.deepEqual(errors(r), [], `${name}: ${it.example}`);
  }
});
