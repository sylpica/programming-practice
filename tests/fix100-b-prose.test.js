import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceAdvanced as csRef } from "../js/types/csharp/reference-advanced.js";

// バッチ100 クラスタB: prose 263件の是正（系統2群＋個別49件）。
// 決定的チェッカー: 是正後のデータ全件を対象ファイルから再抽出して照合する。
const parts = [];
for (let i = 1; i <= 8; i++) parts.push((await import(`../js/types/cpp/reference-advanced-part${i}.js`)).referenceAdvanced);
const g = (arr, n) => arr.find(x => x.name === n);

test("fix100-b prose 群(a): l接尾辞 caution は long double 精度へ是正され75件、旧文面0件", () => {
  let nw = 0;
  for (const it of parts[0]) {
    assert.ok(!(it.caution || "").includes("long double 版も double 精度で計算します"), it.name);
    if ((it.caution || "") === "long double 版は long double 精度で計算します") nw++;
  }
  assert.equal(nw, 75);
});

test("fix100-b prose 対象外: float版 caution 75件は無変更", () => {
  let n = 0;
  for (const it of parts[0]) if ((it.caution || "").startsWith("float 版は引数を float 精度に丸めてから計算し")) n++;
  assert.equal(n, 75);
});

test("fix100-b prose 群(b): #define 項目の name から std:: 接頭辞を除去（NULL は例外）", () => {
  // NULL は例外：剥離すると基礎カタログの "NULL" と同名になり、
  // カタログ統合で高度項目側が重複として破棄される（内容喪失）。
  // 全スイート回帰（adv-y3b-cpp-predicates の重複名ゼロ不変条件）で
  // 検出した自己是正として std::NULL のまま保持する。
  let total = 0;
  const remaining = [];
  for (const i of [4, 5]) for (const it of parts[i]) if ((it.syntax || "").startsWith("#define")) {
    total++;
    if (it.name.startsWith("std::")) remaining.push(it.name);
  }
  assert.equal(total, 139);
  assert.deepEqual(remaining, ["std::NULL"]);
  assert.ok(g(parts[4], "E2BIG") && g(parts[4], "PRIdN") && g(parts[4], "std::NULL") && g(parts[4], "__alignas_is_defined"));
});

test("fix100-b prose C#個別8件", () => {
  assert.ok(g(csRef, "Single.Parse").caution.includes("±Infinity"));
  assert.ok(g(csRef, "Double.Parse").caution.includes("±Infinity"));
  assert.equal(g(csRef, "StringBuilder.Equals").description, "別の StringBuilder と文字列の内容が等しいかを返します。");
  for (const n of ["TimeSpan.FromDays", "TimeSpan.FromHours", "TimeSpan.FromMinutes", "TimeSpan.FromSeconds"])
    assert.ok(g(csRef, n).caution.includes("ティック精度"), n);
  assert.ok(g(csRef, "CollectionExtensions.GetValueOrDefault"));
  assert.ok(!g(csRef, "Dictionary<TKey,TValue>.GetValueOrDefault"));
});

test("fix100-b prose C++個別: レーンA/B", () => {
  for (const n of ["std::ilogb", "std::ilogbf", "std::ilogbl"]) assert.ok(!g(parts[0], n).description.includes("基数に依存しない点が"), n);
  for (const n of ["std::uint8_t", "std::uint16_t", "std::uint32_t", "std::uint64_t"]) assert.ok(!g(parts[0], n).description.includes("負数は"), n);
  assert.equal(g(parts[0], "std::nexttoward").syntax, "double nexttoward(double from, long double to);");
  assert.equal(g(parts[0], "std::pow").syntax, "double pow(double base, double exp);");
  assert.ok(g(parts[0], "std::dextents").syntax.includes("using dextents ="));
  assert.ok(g(parts[3], "std::shuffle").syntax.includes("void shuffle( RandomIt first, RandomIt last, URBG&& gen )"));
  for (const n of ["std::FLT_TRUE_MIN", "std::DBL_TRUE_MIN", "std::LDBL_TRUE_MIN"]) assert.ok(g(parts[3], n).description.includes("（C++17）"), n);
});

test("fix100-b prose C++個別: レーンC/D", () => {
  for (const n of ["SCNiN", "SCNiLEASTN", "SCNiFASTN", "SCNiMAX", "SCNiPTR"]) assert.ok(!g(parts[4], n).description.includes("10進数"), n);
  assert.ok(g(parts[4], "SCNdN").description.includes("符号付き10進数"));
  assert.ok(g(parts[5], "std::string::insert_range").syntax.includes("iterator insert_range(const_iterator pos"));
  for (const n of ["std::hive::assign_range", "std::hive::insert_range"]) assert.ok(g(parts[5], n).description.includes("C++26"), n);
  assert.ok(!g(parts[6], "std::inplace_vector::operator[]").description.includes("キー"));
  assert.ok(!g(parts[6], "std::inplace_vector::at").description.includes("キー"));
  assert.ok(g(parts[6], "std::inplace_vector::reserve").description.includes("std::bad_alloc"));
  for (const n of ["std::stack::emplace", "std::queue::emplace", "std::priority_queue::emplace"]) assert.ok(g(parts[6], n).syntax.includes("decltype(auto)"), n);
  assert.equal(g(parts[6], "std::inplace_vector::erase").returns, "削除位置の次を指すイテレータ");
  assert.equal(g(parts[6], "std::inplace_vector::push_back").returns, "追加した要素への参照");
  assert.equal(g(parts[7], "std::bitset::to_ulong").syntax, "unsigned long to_ulong() const;");
  assert.equal(g(parts[7], "std::bitset::to_ullong").syntax, "unsigned long long to_ullong() const;");
  assert.equal(g(parts[7], "std::match_results::size").syntax, "size_type size() const;");
  assert.ok(g(parts[7], "std::match_results::str").syntax.includes("string_type str("));
  assert.ok(g(parts[7], "std::function::function").syntax.startsWith("function();"));
  assert.ok(g(parts[7], "std::fstream::open").syntax.startsWith("void open(const char* filename"));
  for (const n of ["std::istream::operator=", "std::ostream::operator=", "std::iostream::operator="]) assert.ok(g(parts[7], n).syntax.includes("&&"), n);
  assert.ok(g(parts[7], "std::streambuf::stossc").description.includes("C++17で削除"));
});
