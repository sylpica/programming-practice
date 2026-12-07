// 拡張フェーズ3・追加ブロックY3B（C++ 述語形アルゴリズム）の回帰テスト。
// 期待値はすべて g++ 13.3.0（-std=c++23、libstdc++ 13）の実コンパイル・
// 実走と照合済み（照合の詳細は docs/audit/EXP3-Y3B.md）。
// 述語・生成子はラムダではなく標準関数オブジェクトと bind_front 等の
// 合成で表す（ユーザー定義関数・ラムダはエンジンの対象外）。
// std::bind_back は libstdc++ 13 に未実装（NOEXIST 実測）のため
// カタログ状態は未対応のまま（本ファイルでは状態だけを固定する）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog, countByStatus } from "../js/core/catalog.js";

const d = getDefinition("cpp");
const loaded = await loadAdvanced(d);
if (loaded.engineModule) loaded.engineModule.applyAdvancedEngine(d, null);

const run = async (code) => d.simulate(code, structuredClone(d.model.defaults));
const cpp = (body) =>
  `#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n${body}\n return 0;\n}`;
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text));
const expectOut = async (body, expected) => {
  const r = await run(cpp(body));
  assert.deepEqual(errors(r), [], `${body} -> errors`);
  const joined = (outputs(r)[0] || []).join("");
  assert.equal(joined, expected, body);
};
const expectErr = async (body, pattern) => {
  const r = await run(cpp(body));
  const es = errors(r);
  assert.ok(es.some((e) => pattern.test(e)), `${body} -> ${JSON.stringify(es)}`);
};

const GT0 = "std::bind_front(std::less<int>(), 0)"; // x > 0
const LT0 = "std::bind_front(std::greater<int>(), 0)"; // x < 0
const V = "vector<int> v{3,-1,4,-2,5};";
const SHOW = "for (int x : v) cout << x << ',';";

/* ---------------- カタログ状態（F-02） ---------------- */
test("y3b catalog: 反転60件と残置の状態、F-02 件数", () => {
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded);
  assert.deepEqual(merged.problems || [], []);
  const counts = countByStatus(merged.reference);
  // バッチ53 CFAM-CC-14：fread/fwrite/fread_unlocked/fwrite_unlocked を
  // supported へ反転（対応 +4／未対応 −4）。
  assert.deepEqual(counts, { total: 4948, supported: 1235, unsupported: 3713, unverified: 0 });
  const byName = new Map(merged.reference.map((i) => [i.name, i.status]));
  const flipped = [
    "std::all_of", "std::any_of", "std::none_of", "std::for_each", "std::for_each_n",
    "std::find_if", "std::find_if_not", "std::count_if", "std::copy_if", "std::replace_if",
    "std::replace_copy_if", "std::generate", "std::generate_n", "std::remove_if",
    "std::remove_copy_if", "std::is_partitioned", "std::partition", "std::stable_partition",
    "std::partition_point", "std::partition_copy",
    "std::ranges::all_of", "std::ranges::any_of", "std::ranges::none_of", "std::ranges::for_each",
    "std::ranges::find_if", "std::ranges::find_if_not", "std::ranges::count_if",
    "std::ranges::copy_if", "std::ranges::replace_if", "std::ranges::replace_copy_if",
    "std::ranges::generate", "std::ranges::generate_n", "std::ranges::remove_if",
    "std::ranges::remove_copy_if", "std::ranges::is_partitioned", "std::ranges::partition",
    "std::ranges::stable_partition", "std::ranges::partition_point", "std::ranges::partition_copy",
    "std::transform_reduce", "std::transform_inclusive_scan", "std::transform_exclusive_scan",
    "std::invoke", "std::invoke_r", "std::not_fn", "std::bind_front", "std::bind",
    "std::identity", "std::placeholders::_1", "std::placeholders::_2",
    "std::ranges::equal_to", "std::ranges::not_equal_to", "std::ranges::greater",
    "std::ranges::less", "std::ranges::greater_equal", "std::ranges::less_equal",
    "std::default_searcher", "std::boyer_moore_searcher", "std::boyer_moore_horspool_searcher",
    "std::optional::transform",
  ];
  assert.equal(flipped.length, 60);
  for (const n of flipped) assert.equal(byName.get(n), "supported", n);
  const held = [
    // libstdc++ 13 に未実装（NOEXIST 実測）
    "std::bind_back", "std::ranges::fold_left", "std::ranges::fold_left_first",
    "std::ranges::fold_right", "std::ranges::fold_right_last",
    "std::ranges::fold_left_with_iter", "std::ranges::fold_left_first_with_iter",
    "std::ranges::find_last_if", "std::ranges::find_last_if_not", "std::ranges::for_each_n",
    "std::ranges::shift_left", "std::ranges::shift_right",
    // 基盤不在（型消去ラッパ・参照別名・メンバポインタ）
    "std::function", "std::move_only_function", "std::copyable_function", "std::function_ref",
    "std::bad_function_call", "std::ref", "std::cref", "std::reference_wrapper", "std::mem_fn",
    // 戻り値が optional の呼び出し／バッファ直接書き込みが必要
    "std::optional::and_then", "std::optional::or_else", "std::string::resize_and_overwrite",
  ];
  for (const n of held) assert.equal(byName.get(n), "unsupported", n);
});

/* ---------------- 古典：述語アルゴリズム ---------------- */
test("y3b classical: all_of/any_of/none_of", async () => {
  await expectOut(`${V} cout << std::all_of(v.begin(), v.end(), ${GT0});`, "0");
  await expectOut(`vector<int> v{3,1,4}; cout << std::all_of(v.begin(), v.end(), ${GT0});`, "1");
  await expectOut(`${V} cout << std::any_of(v.begin(), v.end(), ${LT0});`, "1");
  await expectOut(`${V} cout << std::none_of(v.begin(), v.end(), ${LT0});`, "0");
  await expectOut(`vector<int> v; cout << std::all_of(v.begin(), v.end(), ${GT0});`, "1");
});

test("y3b classical: find_if/find_if_not/count_if", async () => {
  await expectOut(
    `vector<int> v{5, 20, 30}; auto it = std::find_if(v.begin(), v.end(), std::bind_front(std::less<int>(), 10)); cout << *it << (it - v.begin());`,
    "201");
  await expectOut(
    `vector<int> v{1, 2}; auto it = std::find_if(v.begin(), v.end(), std::bind_front(std::less<int>(), 10)); cout << (it == v.end());`,
    "1");
  await expectOut(`${V} auto it = std::find_if_not(v.begin(), v.end(), ${GT0}); cout << *it << (it - v.begin());`, "-11");
  await expectOut(`vector<int> v{0,3,0,5,0}; cout << std::count_if(v.begin(), v.end(), std::logical_not<int>());`, "3");
  // 合成述語：not_fn(bind_front(less,0)) は x <= 0
  await expectOut(`${V} cout << std::count_if(v.begin(), v.end(), std::not_fn(${GT0}));`, "2");
});

test("y3b classical: copy_if/replace_if/replace_copy_if", async () => {
  await expectOut(
    `${V} vector<int> out(5, 0); auto e = std::copy_if(v.begin(), v.end(), out.begin(), ${GT0}); cout << (e - out.begin()); for (int x : out) cout << x << ',';`,
    "33,4,5,0,0,");
  await expectOut(`${V} std::replace_if(v.begin(), v.end(), ${LT0}, 0); ${SHOW}`, "3,0,4,0,5,");
  await expectOut(
    `${V} vector<int> out(5, 0); std::replace_copy_if(v.begin(), v.end(), out.begin(), ${LT0}, 0); for (int x : out) cout << x << ','; ${SHOW}`,
    "3,0,4,0,5,3,-1,4,-2,5,");
});

test("y3b classical: remove_if/remove_copy_if（末尾は不変）", async () => {
  await expectOut(`${V} auto last = std::remove_if(v.begin(), v.end(), ${LT0}); cout << (last - v.begin()); ${SHOW}`, "33,4,5,-2,5,");
  await expectOut(
    `${V} vector<int> out(5, 0); auto e = std::remove_copy_if(v.begin(), v.end(), out.begin(), ${LT0}); cout << (e - out.begin()); for (int x : out) cout << x << ',';`,
    "33,4,5,0,0,");
});

test("y3b classical: generate/generate_n（定数生成子）", async () => {
  const GEN = "std::bind_front(std::plus<int>(), 1, 2)";
  await expectOut(`vector<int> v(4); std::generate(v.begin(), v.end(), ${GEN}); ${SHOW}`, "3,3,3,3,");
  await expectOut(`vector<int> v(5, 0); auto it = std::generate_n(v.begin(), 3, ${GEN}); cout << (it - v.begin()); ${SHOW}`, "33,3,3,0,0,");
});

test("y3b classical: for_each の戻り値と for_each_n", async () => {
  await expectOut(`${V} auto f = std::for_each(v.begin(), v.end(), std::negate<int>()); cout << f(5); ${SHOW}`, "-53,-1,4,-2,5,");
  await expectOut(`${V} auto it = std::for_each_n(v.begin(), 2, std::negate<int>()); cout << (it - v.begin());`, "2");
});

test("y3b classical: partition 系（libstdc++ の要素順を再現）", async () => {
  await expectOut(
    `vector<int> v{3,-1,4,-2,5,-3,0,7}; auto mid = std::partition(v.begin(), v.end(), ${GT0}); cout << (mid - v.begin()); ${SHOW}`,
    "43,7,4,5,-2,-3,0,-1,");
  await expectOut(
    `vector<int> v{-5,2,-3,4,-1,6}; auto mid = std::partition(v.begin(), v.end(), ${GT0}); cout << (mid - v.begin()); ${SHOW}`,
    "36,2,4,-3,-1,-5,");
  await expectOut(`${V} auto mid = std::stable_partition(v.begin(), v.end(), ${GT0}); cout << (mid - v.begin()); ${SHOW}`, "33,4,5,-1,-2,");
  await expectOut(`vector<int> v{3,4,5,-1,-2}; auto mid = std::partition_point(v.begin(), v.end(), ${GT0}); cout << (mid - v.begin()) << *mid;`, "3-1");
  await expectOut(`vector<int> v{3,4,-1,-2}; cout << std::is_partitioned(v.begin(), v.end(), ${GT0});`, "1");
  await expectOut(
    `${V} vector<int> pos(5, 0), neg(5, 0); auto pr = std::partition_copy(v.begin(), v.end(), pos.begin(), neg.begin(), ${GT0}); cout << (pr.first - pos.begin()) << (pr.second - neg.begin()); for (int x : pos) cout << x << ','; for (int x : neg) cout << x << ',';`,
    "323,4,5,0,0,-1,-2,0,0,0,");
});

/* ---------------- ranges：述語アルゴリズム ---------------- */
test("y3b ranges: all_of/any_of/none_of/find_if/count_if", async () => {
  await expectOut(`${V} cout << std::ranges::all_of(v, ${GT0}) << std::ranges::any_of(v, ${LT0}) << std::ranges::none_of(v, ${LT0});`, "010");
  await expectOut(
    `vector<int> v{5, 20, 30}; auto it = std::ranges::find_if(v, std::bind_front(std::less<int>(), 10)); cout << *it << (it - v.begin());`,
    "201");
  await expectOut(`${V} auto it = std::ranges::find_if_not(v, ${GT0}); cout << *it << (it - v.begin());`, "-11");
  await expectOut(`vector<int> v{0,3,0,5,0}; cout << std::ranges::count_if(v, std::logical_not<int>());`, "3");
  await expectOut(`string s = "aXbX"; auto it = std::ranges::find_if(s, std::bind_front(std::equal_to<char>(), 'X')); cout << *it << (it - s.begin());`, "X1");
});

test("y3b ranges: copy_if/replace 系の結果構造体", async () => {
  await expectOut(
    `${V} vector<int> out(5, 0); auto res = std::ranges::copy_if(v, out.begin(), ${GT0}); cout << (res.in - v.begin()) << (res.out - out.begin()); for (int x : out) cout << x << ',';`,
    "533,4,5,0,0,");
  await expectOut(`${V} auto it = std::ranges::replace_if(v, ${LT0}, 0); cout << (it - v.begin()); ${SHOW}`, "53,0,4,0,5,");
  await expectOut(
    `${V} vector<int> out(5, 0); auto res = std::ranges::replace_copy_if(v, out.begin(), ${LT0}, 0); cout << (res.out - out.begin()); for (int x : out) cout << x << ',';`,
    "53,0,4,0,5,");
  await expectOut(
    `${V} vector<int> pos(5, 0), neg(5, 0); auto res = std::ranges::partition_copy(v, pos.begin(), neg.begin(), ${GT0}); cout << (res.in - v.begin()) << (res.out1 - pos.begin()) << (res.out2 - neg.begin());`,
    "532");
});

test("y3b ranges: remove_if の subrange と erase イディオム", async () => {
  await expectOut(`${V} auto sub = std::ranges::remove_if(v, ${LT0}); cout << (sub.begin() - v.begin()) << (sub.end() - v.begin()); ${SHOW}`, "353,4,5,-2,5,");
  await expectOut(`${V} auto sub = std::ranges::remove_if(v, ${LT0}); v.erase(sub.begin(), sub.end()); cout << v.size(); ${SHOW}`, "33,4,5,");
  await expectOut(
    `${V} vector<int> out(5, 0); auto res = std::ranges::remove_copy_if(v, out.begin(), ${LT0}); cout << (res.out - out.begin()); for (int x : out) cout << x << ',';`,
    "33,4,5,0,0,");
});

test("y3b ranges: partition 系の subrange", async () => {
  await expectOut(
    `vector<int> v{3,-1,4,-2,5,-3,0,7}; auto sub = std::ranges::partition(v, ${GT0}); cout << (sub.begin() - v.begin()) << sub.size(); ${SHOW}`,
    "443,7,4,5,-2,-3,0,-1,");
  await expectOut(`${V} auto sub = std::ranges::stable_partition(v, ${GT0}); cout << (sub.begin() - v.begin()) << sub.size(); ${SHOW}`, "323,4,5,-1,-2,");
  await expectOut(`vector<int> v{3,4,5,-1,-2}; auto it = std::ranges::partition_point(v, ${GT0}); cout << (it - v.begin()) << *it;`, "3-1");
  await expectOut(`vector<int> v{3,4,-1,-2}; cout << std::ranges::is_partitioned(v, ${GT0});`, "1");
});

test("y3b ranges: generate/generate_n/for_each の fun フィールド", async () => {
  const GEN = "std::bind_front(std::plus<int>(), 1, 2)";
  await expectOut(`vector<int> v(4); auto it = std::ranges::generate(v, ${GEN}); cout << (it - v.begin()); ${SHOW}`, "43,3,3,3,");
  await expectOut(`vector<int> v(5, 0); auto it = std::ranges::generate_n(v.begin(), 3, ${GEN}); cout << (it - v.begin()); ${SHOW}`, "33,3,3,0,0,");
  await expectOut(`${V} auto res = std::ranges::for_each(v, std::negate<int>()); cout << (res.in - v.begin()) << res.fun(5); ${SHOW}`, "5-53,-1,4,-2,5,");
});

/* ---------------- <numeric> transform 系 ---------------- */
test("y3b numeric: transform_reduce の3形式", async () => {
  await expectOut(`vector<int> a{1,2,3}, b{4,5,6}; cout << std::transform_reduce(a.begin(), a.end(), b.begin(), 0);`, "32");
  await expectOut(`vector<int> v{1,2,3,4}; cout << std::transform_reduce(v.begin(), v.end(), 0, std::plus<int>(), std::negate<int>());`, "-10");
  await expectOut(`vector<int> a{1,2,3}, b{4,5,6}; cout << std::transform_reduce(a.begin(), a.end(), b.begin(), 100, std::plus<int>(), std::multiplies<int>());`, "132");
});

test("y3b numeric: transform_inclusive_scan/exclusive_scan", async () => {
  await expectOut(
    `${V} vector<int> out(5, 0); auto e = std::transform_inclusive_scan(v.begin(), v.end(), out.begin(), std::plus<int>(), std::negate<int>()); cout << (e - out.begin()); for (int x : out) cout << x << ',';`,
    "5-3,-2,-6,-4,-9,");
  await expectOut(
    `${V} vector<int> out(5, 0); std::transform_inclusive_scan(v.begin(), v.end(), out.begin(), std::plus<int>(), std::negate<int>(), 100); for (int x : out) cout << x << ',';`,
    "97,98,94,96,91,");
  await expectOut(
    `${V} vector<int> out(5, 0); auto e = std::transform_exclusive_scan(v.begin(), v.end(), out.begin(), 0, std::plus<int>(), std::negate<int>()); cout << (e - out.begin()); for (int x : out) cout << x << ',';`,
    "50,-3,-2,-6,-4,");
});

/* ---------------- <functional> ラッパ群 ---------------- */
test("y3b functional: invoke/invoke_r", async () => {
  await expectOut(`cout << std::invoke(std::plus<int>(), 40, 2);`, "42");
  await expectOut(`auto f = std::negate<int>(); cout << std::invoke(f, 7);`, "-7");
  await expectOut(`double r = std::invoke_r<double>(std::plus<int>(), 40, 2); cout << r;`, "42");
  await expectOut(`cout << std::invoke_r<int>(std::plus<double>(), 1.5, 2.5);`, "4");
  await expectOut(`std::invoke_r<void>(std::plus<int>(), 1, 2); cout << 9;`, "9");
});

test("y3b functional: not_fn/bind_front/bind とプレースホルダ", async () => {
  await expectOut(`auto pred = std::not_fn(std::less<int>()); cout << pred(2, 3) << pred(3, 2);`, "01");
  await expectOut(`auto add5 = std::bind_front(std::plus<int>(), 5); cout << add5(3);`, "8");
  await expectOut(`auto add5 = std::bind(std::plus<int>(), std::placeholders::_1, 5); cout << add5(3);`, "8");
  await expectOut(`auto f = std::bind(std::minus<int>(), std::placeholders::_2, std::placeholders::_1); cout << f(3, 10);`, "7");
  // プレースホルダに対応する引数が無い呼び出しはエラー（実物はコンパイルエラー）。
  await expectErr(`auto f = std::bind(std::minus<int>(), std::placeholders::_2, std::placeholders::_1); cout << f(3);`, /プレースホルダ/);
});

test("y3b functional: identity と ranges 関数オブジェクト型", async () => {
  await expectOut(`cout << std::identity{}(42);`, "42");
  await expectOut(`cout << std::identity()(42);`, "42");
  await expectOut(`cout << std::ranges::less{}(2, 3) << std::ranges::less{}(3, 2);`, "10");
  await expectOut(`cout << std::ranges::equal_to{}(2, 2);`, "1");
  await expectOut(`auto c = std::ranges::greater{}; cout << c(3, 2);`, "1");
});

/* ---------------- 探索子 ---------------- */
test("y3b searchers: 3種の探索子と std::search", async () => {
  await expectOut(
    `vector<int> v{1,2,3,4,2,3}; vector<int> w{2,3}; auto it = std::search(v.begin(), v.end(), std::default_searcher(w.begin(), w.end())); cout << (it - v.begin());`,
    "1");
  await expectOut(
    `vector<int> v{1,2,3}; vector<int> w{9,9}; auto it = std::search(v.begin(), v.end(), std::boyer_moore_searcher(w.begin(), w.end())); cout << (it == v.end());`,
    "1");
  await expectOut(
    `string s = "hello world"; string pat = "wor"; auto it = std::search(s.begin(), s.end(), std::boyer_moore_horspool_searcher(pat.begin(), pat.end())); cout << (it - s.begin());`,
    "6");
  await expectOut(
    `vector<int> v{1,2,3}; vector<int> w; auto it = std::search(v.begin(), v.end(), std::default_searcher(w.begin(), w.end())); cout << (it - v.begin());`,
    "0");
});

/* ---------------- optional::transform と auto 推論 ---------------- */
test("y3b optional: transform（auto 推論を含む）", async () => {
  await expectOut(`std::optional<int> o = 2; auto r = o.transform(std::negate<int>()); cout << r.value();`, "-2");
  await expectOut(`std::optional<int> o; auto r = o.transform(std::negate<int>()); cout << r.has_value();`, "0");
  await expectOut(
    `std::optional<int> o = 3; auto r = o.transform(std::negate<int>()); auto q = r.transform(std::bind_front(std::plus<int>(), 10)); cout << q.value();`,
    "7");
  await expectOut(`std::optional<int> o = 2; std::optional<int> r = o.transform(std::negate<int>()); cout << r.value();`, "-2");
});

/* ---------------- 正直な停止（残置側） ---------------- */
test("y3b honesty: ラムダ述語・fold・関数オブジェクトでない述語は停止する", async () => {
  await expectErr(`${V} cout << std::all_of(v.begin(), v.end(), [](int x){ return x > 0; });`, /未対応/);
  await expectErr(`${V} cout << std::ranges::fold_left(v, 0, std::plus<int>());`, /未対応/);
  await expectErr(`${V} cout << std::all_of(v.begin(), v.end(), 42);`, /未対応/);
});
