// 拡張フェーズ3・ブロックY3（C++ 残部）の回帰テスト。
// 期待値はすべて g++ 13.3.0（-std=c++23、libstdc++ 13）の実コンパイル・
// 実走と照合済み（照合の詳細は docs/audit/EXP3-Y3.md）。
// <cstdio> は C と共通のメモリ内 stdio モデル（lib-stdio-advanced.js）を
// C++ 側にも配線したもの。マクロ（SEEK_SET 等）は C と同じく名前として
// 解決せず数値で代替する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";

// <cstdio> ライブラリは高度エンジン（advanced-engine.js）経由で入るため、
// アプリ本体（app.js）と同じ手順で配線する：loadAdvanced が返した
// engineModule の applyAdvancedEngine を定義へ適用する。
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

/* ---------------- <cstdio> 書式系 ---------------- */
test("y3 stdio: sprintf/snprintf/sscanf（C と共通モデル）", async () => {
  await expectOut(
    `char buf[32]; int r = sprintf(buf, "%d-%s", 42, "hi"); cout << r << buf;`,
    "542-hi");
  await expectOut(
    `char buf[8]; int r = snprintf(buf, 8, "%s", "abcdefghij"); cout << r << buf;`,
    "10abcdefg");
  await expectOut(
    `int n; float f; sscanf("42 1.5", "%d %f", &n, &f); cout << n << f;`,
    "421.5");
  // 長さ修飾子は C モデルと同じく未対応（正直な停止）。
  await expectErr(
    `double d; sscanf("1.5", "%lf", &d);`,
    /未対応/);
});

test("y3 stdio: ファイル往復・位置・指標", async () => {
  await expectOut(
    `FILE* f = fopen("memo.txt", "w"); fputs("0123456789", f); fclose(f); f = fopen("memo.txt", "r"); fseek(f, 3, 0); cout << (char)fgetc(f) << ftell(f); fclose(f);`,
    "34");
  await expectOut(
    `FILE* f = fopen("a.txt", "w"); fprintf(f, "%d", 42); fclose(f); f = fopen("a.txt", "r"); char buf[16]; fgets(buf, 16, f); cout << buf; fclose(f);`,
    "42");
  await expectOut(
    `FILE* f = fopen("x.txt", "w"); fputs("ab", f); fclose(f); f = fopen("x.txt", "r"); cout << fgetc(f) << fgetc(f) << feof(f); cout << fgetc(f) << feof(f);`,
    "97980-11");
  await expectOut(
    `FILE* f = tmpfile(); fputs("zz", f); rewind(f); cout << (char)fgetc(f); fclose(f);`,
    "z");
  await expectOut(
    `FILE* f = fopen("a.txt", "w"); fclose(f); cout << rename("a.txt", "b.txt"); cout << remove("b.txt"); cout << remove("b.txt");`,
    "00-1");
  await expectOut(
    `int n = 7; int r = scanf("%d", &n); cout << r << n;`,
    "-17");
  // マクロは名前として使えない（C と同じ割り切り・数値で代替）。
  await expectErr(
    `FILE* f = fopen("a.txt", "w"); fseek(f, 0, SEEK_SET);`,
    /SEEK_SET/);
  // va_list 形式は C と同じく未対応。
  await expectErr(`vfprintf(stdout, "%d", 1);`, /未対応|説明に対応していません/);
});

/* ---------------- 古典アルゴリズム ---------------- */
test("y3 algo: コピー・集合・ヒープ系", async () => {
  await expectOut(
    `vector<int> v{1,2,3,0,0}; copy_backward(v.begin(), v.begin()+3, v.end()); cout << v[2] << v[3] << v[4];`,
    "123");
  await expectOut(
    `vector<int> a{1,2}, b{3,4}; auto e = swap_ranges(a.begin(), a.end(), b.begin()); cout << a[0] << b[0] << (e == b.end());`,
    "311");
  await expectOut(
    `vector<int> a{1,3}, b{2,4}, o(4); merge(a.begin(), a.end(), b.begin(), b.end(), o.begin()); cout << o[0] << o[1] << o[2] << o[3];`,
    "1234");
  await expectOut(
    `vector<int> a{1,2}, b{2,3}, o(4); auto e = set_union(a.begin(), a.end(), b.begin(), b.end(), o.begin()); cout << o[0] << o[1] << o[2] << (e - o.begin());`,
    "1233");
  await expectOut(
    `vector<int> v{3,1,2}; make_heap(v.begin(), v.end()); cout << v[0]; sort_heap(v.begin(), v.end()); cout << v[0] << v[1] << v[2];`,
    "3123");
  await expectOut(
    `vector<int> v{3,1,2}; auto p = minmax_element(v.begin(), v.end()); cout << *p.first << *p.second;`,
    "13");
  await expectOut(
    `vector<int> v{3,1,2}, o(2); partial_sort_copy(v.begin(), v.end(), o.begin(), o.end()); cout << o[0] << o[1];`,
    "12");
});

test("y3 algo: 検索・畳み込み・シフト", async () => {
  await expectOut(
    `vector<int> v{1,2,1,2,3}, p{1,2}; cout << (find_end(v.begin(), v.end(), p.begin(), p.end()) - v.begin()); cout << (search(v.begin(), v.end(), p.begin(), p.end()) - v.begin()); cout << (search_n(v.begin(), v.end(), 2, 9) == v.end());`,
    "201");
  await expectOut(
    `vector<int> v{1,3,2}; cout << *is_sorted_until(v.begin(), v.end()); vector<int> w{1,2,2,3}; cout << *adjacent_find(w.begin(), w.end());`,
    "22");
  await expectOut(
    `vector<int> v{1,2,3}; cout << reduce(v.begin(), v.end()) << reduce(v.begin(), v.end(), 10);`,
    "616");
  await expectOut(
    `vector<int> v{1,2,3,4}; auto e = shift_left(v.begin(), v.end(), 2); cout << v[0] << v[1] << (e == v.begin() + 2);`,
    "341");
  await expectOut(
    `vector<int> a{1,2}, b{10,20}, o(2); transform(a.begin(), a.end(), b.begin(), o.begin(), plus<int>()); cout << o[0] << o[1];`,
    "1122");
});

/* ---------------- ranges ---------------- */
test("y3 ranges: 結果構造体と部分範囲", async () => {
  await expectOut(
    `vector<int> v{1,2}, o(2); auto r = ranges::copy(v, o.begin()); cout << o[0] << o[1] << (r.out == o.end()) << (r.in == v.end());`,
    "1211");
  await expectOut(
    `vector<int> v{1,2,1,3}; auto r = ranges::remove(v, 1); v.erase(r.begin(), r.end()); cout << v.size() << v[0] << v[1];`,
    "223");
  await expectOut(
    `vector<int> v{1,1,2}; auto r = ranges::unique(v); cout << r.size();`,
    "1");
  await expectOut(
    `vector<int> v{1,2,2,3}; auto r = ranges::equal_range(v, 2); cout << r.size() << (r.begin() == v.begin() + 1);`,
    "21");
  await expectOut(
    `vector<int> v{3,1,2}; auto r = ranges::minmax_element(v); cout << *r.min << *r.max;`,
    "13");
  await expectOut(
    `vector<int> v{1,1,2}; auto r = ranges::search_n(v, 2, 1); cout << r.size() << (r.begin() == v.begin());`,
    "21");
  await expectOut(
    `vector<int> v{1,2,1}; auto r = ranges::find_last(v, 1); cout << *r.begin() << r.size();`,
    "11");
});

test("y3 ranges: 値・イテレータ操作・その他", async () => {
  await expectOut(
    `cout << ranges::clamp(5, 1, 3) << ranges::clamp(0, 1, 3);`,
    "31");
  await expectOut(
    `vector<int> v{1,2,3}; auto it = v.begin(); ranges::advance(it, 2); cout << *it << ranges::distance(v.begin(), v.end()) << *ranges::next(v.begin()) << *ranges::prev(v.end());`,
    "3323");
  await expectOut(
    `vector<int> v(3); auto r = ranges::iota(v, 5); cout << v[0] << v[2] << r.value << (r.out == v.end());`,
    "5781");
  await expectOut(
    `auto r = ranges::minmax(3, 7); cout << r.min << r.max;`,
    "37");
  await expectOut(
    `vector<int> v{1,2,3}, o(3); ranges::rotate_copy(v, v.begin()+1, o.begin()); cout << o[0] << o[1] << o[2] << v[0];`,
    "2311");
  await expectOut(
    `vector<int> v{1,2}, o(2); ranges::transform(v, o.begin(), negate<int>()); cout << o[0] << o[1];`,
    "-1-2");
  await expectOut(
    `vector<int> a{1,2,3}, b{2}; cout << ranges::includes(a, b);`,
    "1");
  // libstdc++ 13 に無い ranges 版シフトは名指しで停止する。
  await expectErr(
    `vector<int> v{1,2}; ranges::shift_left(v, 1);`,
    /未実装のため未対応/);
});

/* ---------------- 関数オブジェクト ---------------- */
test("y3 funobj: 標準ファンクタの構築と適用", async () => {
  await expectOut(
    `cout << plus<int>{}(2, 3) << minus<int>{}(5, 3) << multiplies<int>{}(2, 3) << divides<int>{}(6, 3) << modulus<int>{}(7, 3) << negate<int>{}(5);`,
    "52621-5");
  await expectOut(
    `cout << equal_to<int>{}(2, 2) << not_equal_to<int>{}(2, 3) << greater<int>{}(3, 2) << less<int>{}(2, 3) << greater_equal<int>{}(3, 3) << less_equal<int>{}(2, 3);`,
    "111111");
  await expectOut(
    `cout << logical_and<bool>{}(true, false) << logical_or<bool>{}(true, false) << logical_not<bool>{}(true);`,
    "010");
  await expectOut(
    `cout << bit_and<int>{}(6, 3) << bit_or<int>{}(4, 1) << bit_xor<int>{}(5, 3) << bit_not<int>{}(0);`,
    "256-1");
  await expectOut(
    `auto f = plus<int>{}; cout << f(10, 20); cout << plus<string>{}("a", "b"); cout << hash<int>{}(42);`,
    "30ab42");
  // 64 ビットハッシュは安全整数の範囲を超えるため正直に停止する。
  await expectErr(`cout << hash<string>{}("a");`, /未確認/);
});

test("y3 funobj: 連想コンテナの比較・ハッシュ取得", async () => {
  await expectOut(
    `map<string, int> m{{"a", 1}}; auto comp = m.key_comp(); cout << comp("a", "b");`,
    "1");
  await expectOut(
    `map<string, int> m{{"a", 1}, {"b", 2}}; auto vc = m.value_comp(); auto it = m.begin(); auto it2 = it; ++it2; cout << vc(*it, *it2);`,
    "1");
  await expectOut(
    `set<int> s{1, 2}; auto comp = s.key_comp(); cout << comp(1, 2);`,
    "1");
  await expectOut(
    `unordered_map<string, int> m{{"a", 1}}; auto eq = m.key_eq(); cout << eq("a", "a") << eq("a", "b");`,
    "10");
});

/* ---------------- ポインタ（data／c_str） ---------------- */
test("y3 ptr: data() の別名と c_str", async () => {
  await expectOut(
    `vector<int> v{1,2,3}; auto p = v.data(); p[0] = 9; v[1] = 42; cout << v[0] << p[1] << (p == v.data());`,
    "9421");
  await expectOut(
    `array<int, 3> a = {4, 5, 6}; auto p = a.data(); cout << *p << p[2];`,
    "46");
  await expectOut(
    `string s = "abc"; auto p = s.c_str(); cout << p << p[1] << (p == s.c_str());`,
    "abcb1");
  await expectOut(
    `string_view sv = "abc"; auto p = sv.data(); cout << p[0] << p[2];`,
    "ac");
  await expectOut(
    `vector<int> v{7,8}; auto p = data(v); cout << *p; int arr[2] = {3, 4}; auto q = data(arr); cout << *q << q[1];`,
    "734");
  await expectOut(
    `vector<int> v{7,8}; auto p = ranges::data(v); cout << *p << p[1];`,
    "78");
  // string::data は書き込み別名を再現できないため未対応のまま。
  await expectErr(`string s = "ab"; auto p = s.data();`, /未対応|説明に対応していません/);
});

/* ---------------- デストラクタ・variant 一時オブジェクト ---------------- */
test("y3 misc: デストラクタ項目の例と variant への文字列代入", async () => {
  await expectOut(
    `int n = 0; { map<string, int> m{{"a", 1}}; n = (int)m.size(); } cout << n;`,
    "1");
  await expectOut(
    `{ stack<int> st; st.push(1); } cout << "done";`,
    "done");
  await expectOut(
    `variant<int, string> v; v = string{"a"}; cout << get<string>(v);`,
    "a");
  await expectOut(
    `variant<int, string> a = 1, b = string{"x"}; a.swap(b); cout << get<string>(a) << get<int>(b);`,
    "x1");
});
