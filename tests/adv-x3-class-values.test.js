// 拡張フェーズ2・ブロックX3（C++ クラス値モデル）の回帰テスト。
// 期待値はすべて g++ 13.3.0（-std=c++23、libstdc++ 13）の実コンパイル・
// 実走と照合済み（照合の詳細は docs/audit/EXP2-X3.md）。
// unordered のバケット数・反復順は libstdc++ の _Hashtable 実装
// （素数リハッシュ方針・バケット先頭挿入）を逐語モデル化して一致させた。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

const run = async (code) => {
  const d = getDefinition("cpp");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const cpp = (body) =>
  `#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n${body}\n return 0;\n}`;
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text));
const expectOut = async (body, expected) => {
  const r = await run(cpp(body));
  assert.deepEqual(errors(r), [], `${body} -> errors`);
  // 出力は cout 文の実行ごとに分かれるため、連結して照合する。
  const joined = (outputs(r)[0] || []).join("");
  assert.equal(joined, expected, body);
};
const expectErr = async (body, pattern) => {
  const r = await run(cpp(body));
  const es = errors(r);
  assert.ok(es.some((e) => pattern.test(e)), `${body} -> ${JSON.stringify(es)}`);
};

/* ---------------- deque ---------------- */
test("x3 deque: 両端操作・要素アクセス・範囲 for", async () => {
  await expectOut(
    `deque<int> d = {2, 3}; d.push_front(1); d.push_back(4); d.pop_front(); cout << d.front() << d.back() << d.size() << d.at(1); d[0] = 20; for (int x : d) cout << x << ",";`,
    "243320,3,4,");
  await expectOut(
    `deque<string> d; d.emplace_front("a"); d.emplace_back("b"); cout << d.front() << d.back(); d.clear(); cout << d.empty();`,
    "ab1");
  await expectErr(`deque<int> d = {1}; cout << d.at(5);`, /out_of_range/);
});

/* ---------------- map / set ---------------- */
test("x3 map: 挿入形・検索・代入", async () => {
  await expectOut(
    `map<string, int> m; m["b"] = 2; m.insert({"a", 1}); m.insert_or_assign("b", 22); auto r = m.try_emplace("c", 3); cout << r.second << m.size() << m.at("b"); for (auto& p : m) cout << p.first << p.second << ",";`,
    "1322a1,b22,c3,");
  await expectOut(
    `map<int, int> m = {{3, 3}, {1, 1}, {2, 2}}; cout << m.count(2) << m.contains(9); auto lo = m.lower_bound(2); cout << lo->first; auto er = m.equal_range(2); cout << (er.first == lo); m.erase(1); cout << m.size();`,
    "10212");
  await expectErr(`map<int, int> m; cout << m.at(1);`, /out_of_range/);
});

test("x3 map/set: extract・merge・ノードハンドル", async () => {
  await expectOut(
    `map<int, int> a = {{1, 1}, {2, 2}}, b = {{2, 9}, {3, 3}}; a.merge(b); cout << a.size() << b.size() << b.begin()->first; auto n = a.extract(2); cout << n.empty() << n.key() << n.mapped(); auto r = a.insert(move(n)); cout << r.inserted << r.node.empty() << a.at(2);`,
    "312022112");
  await expectOut(
    `set<int> s = {1, 2, 3}; auto n = s.extract(2); n.value() == 2; cout << n.value(); s.insert(move(n)); cout << s.size(); auto it = s.find(3); s.erase(it); cout << s.size() << s.count(3);`,
    "2320");
});

test("x3 set: 範囲 for のキー変更は実物どおり禁止", async () => {
  await expectErr(`set<int> s = {1, 2}; for (auto& x : s) x = 9;`, /変更できません/);
  await expectOut(
    `map<int, int> m = {{1, 1}, {2, 2}}; for (auto& p : m) p.second *= 10; cout << m[1] << m[2];`,
    "1020");
});

test("x3 map: insert の hint 形と波括弧単体", async () => {
  await expectOut(
    `map<string, int> m; m.insert(m.begin(), {"a", 2}); auto it = m.emplace_hint(m.end(), "z", 3); cout << it->first << m.size();`,
    "z2");
});

/* ---------------- unordered_map / unordered_set ---------------- */
test("x3 unordered_map: バケット遷移と反復順（libstdc++ 照合）", async () => {
  await expectOut(
    `unordered_map<int, int> m; cout << m.bucket_count(); for (int i = 0; i < 13; i++) m[i] = i; cout << m.bucket_count(); m[13] = 13; cout << m.bucket_count(); for (auto& p : m) cout << p.first << ",";`,
    "1132913,0,1,2,3,4,5,6,7,8,9,10,11,12,");
  await expectOut(
    `unordered_map<int, int> m; m.reserve(100); cout << m.bucket_count(); m.rehash(0); cout << m.bucket_count(); cout << m.load_factor();`,
    "10320");
  await expectOut(
    `unordered_map<int, int> m; for (int i = 0; i < 15; i++) m[i] = i * 10; cout << m.bucket_count() << m.size() << m.at(3);`,
    "291530");
});

test("x3 unordered_map: max_load_factor の setter は次回挿入で効く", async () => {
  await expectOut(
    `unordered_map<int, int> m; m.max_load_factor(2.0); for (int i = 0; i < 15; i++) m[i] = i; cout << m.bucket_count(); for (int i = 15; i < 30; i++) m[i] = i; cout << m.bucket_count() << m.size();`,
    "171730");
});

test("x3 unordered: swap はバケット状態ごと交換、文字列キーの反復順", async () => {
  await expectOut(
    `unordered_map<int, int> a; for (int i = 0; i < 20; i++) a[i] = i; unordered_map<int, int> b; b.swap(a); cout << b.bucket_count() << b.size(); for (int i = 20; i < 30; i++) b[i] = i; cout << b.bucket_count();`,
    "292059");
  await expectOut(
    `unordered_map<string, int> m; string keys[3] = {"red", "green", "blue"}; for (int i = 0; i < 3; i++) m[keys[i]] = i; cout << m.count("red") << m.contains("blue"); cout << m.bucket( "red") < m.bucket_count();`,
    "111");
  await expectErr(`unordered_map<int, int> m; cout << m.at(1);`, /out_of_range/);
});

test("x3 unordered_set: 挿入・削除・extract", async () => {
  await expectOut(
    `unordered_set<int> s = {5, 4, 3, 2, 1}; for (int v : s) cout << v << ","; cout << s.size(); s.erase(3); cout << s.count(3); auto n = s.extract(4); cout << n.value(); s.insert(move(n)); cout << s.size();`,
    "1,2,3,4,5,5044");
});

/* ---------------- stack / queue / priority_queue ---------------- */
test("x3 stack/queue: 適応コンテナの基本動作", async () => {
  await expectOut(
    `stack<int> st; st.push(1); st.push(2); cout << st.top(); st.pop(); cout << st.top() << st.size(); queue<int> q; q.push(1); q.push(2); cout << q.front() << q.back(); q.pop(); cout << q.front();`,
    "211122");
  await expectOut(
    `deque<int> dd = {7, 8}; stack<int> st(dd); cout << st.top(); queue<int> q(dd); cout << q.front() << q.back();`,
    "878");
});

test("x3 priority_queue: ヒープ順序（greater 反転含む）", async () => {
  await expectOut(
    `priority_queue<int> pq; pq.push(3); pq.push(1); pq.push(4); pq.push(1); pq.push(5); while (!pq.empty()) { cout << pq.top(); pq.pop(); }`,
    "54311");
  await expectOut(
    `priority_queue<int, vector<int>, greater<int>> pq; pq.push(3); pq.push(1); pq.push(4); while (!pq.empty()) { cout << pq.top(); pq.pop(); }`,
    "134");
  await expectOut(
    `vector<int> v = {9, 3, 7, 1, 8, 2}; priority_queue<int> pq(v.begin(), v.end()); cout << pq.top(); pq.pop(); cout << pq.top();`,
    "98");
});

/* ---------------- pair / tuple ---------------- */
test("x3 pair/tuple: get・tie・make_tuple・代入", async () => {
  await expectOut(
    `auto t = make_tuple(1, string("two"), 3.5); get<0>(t) = 10; cout << get<0>(t) << get<1>(t); int a; string b; tie(a, b) = make_tuple(7, string("x")); cout << a << b;`,
    "10two7x");
  await expectOut(
    `pair<int, int> p = {1, 2}; auto q = make_pair(3, 4); cout << (p < q) << (p == make_pair(1, 2)); auto c = tuple_cat(make_tuple(1), make_tuple(2, 3)); cout << get<2>(c);`,
    "113");
  await expectOut(
    `tuple<int, int> t = {1, 2}; get<int>(t) = 9; cout << get<0>(t);`,
    "9");
});

/* ---------------- optional ---------------- */
test("x3 optional: 値の有無・value_or・逆参照・例外", async () => {
  await expectOut(
    `optional<int> o; cout << o.has_value() << o.value_or(42); o = 7; cout << *o << o.value(); o.reset(); cout << o.has_value(); optional<int> p = nullopt; cout << (p == nullopt) << (o == p);`,
    "04277011");
  await expectOut(
    `optional<string> o = string("abc"); cout << o->size(); auto n = o->find("b"); cout << n; o->append("d"); cout << *o;`,
    "31abcd");
  await expectErr(`optional<int> o; cout << o.value();`, /bad_optional_access/);
  await expectOut(
    `optional<int> a = 1, b = 2, c; cout << (a < b) << (c < a) << (a == 1) << (c == nullopt);`,
    "1111");
});

/* ---------------- variant ---------------- */
test("x3 variant: index・get・get_if・holds_alternative", async () => {
  await expectOut(
    `variant<int, string> v = 42; cout << v.index() << get<int>(v); v = string("hi"); cout << v.index() << get<1>(v) << holds_alternative<string>(v); auto p = get_if<string>(&v); cout << *p; cout << (get_if<int>(&v) == nullptr);`,
    "0421hi1hi1");
  await expectOut(
    `variant<int, string> v; v.emplace<1>("x"); cout << get<string>(v); v.emplace<0>(3); cout << get<0>(v);`,
    "x3");
  await expectErr(`variant<int, string> v = 1; cout << get<string>(v);`, /bad_variant_access/);
});

/* ---------------- span ---------------- */
test("x3 span: 書込み透過・subspan・境界", async () => {
  await expectOut(
    `vector<int> v = {1, 2, 3, 4}; span<int> s(v); auto tail = s.subspan(2); tail[0] = 30; cout << v[2] << s.size() << s.first(2).size() << s.last(1)[0]; cout << s.front() << s.back();`,
    "3042414");
  await expectOut(
    `array<int, 3> a = {5, 6, 7}; span<const int> s(a); cout << s[1] << s.size(); string str = "abc"; span<char> sc(str); sc[0] = 'A'; cout << str;`,
    "63Abc");
  await expectErr(`array<int, 2> a = {1, 2}; span<int> s(a); cout << s.at(5);`, /out_of_range/);
});

/* ---------------- string_view ---------------- */
test("x3 string_view: 検索族・npos・部分文字列・出力", async () => {
  await expectOut(
    `string_view sv = "hello world"; cout << sv.find("o") << sv.rfind("o") << sv.substr(6) << sv.size(); cout << (sv.find("z") == string_view::npos); sv.remove_prefix(6); cout << sv;`,
    "47world111world");
  await expectOut(
    `string s = "base"; string_view sv = s; cout << sv.starts_with("ba") << sv.ends_with("se") << sv.compare("base"); s = "changed"; cout << sv; string t = "x"; t += sv.substr(0, 2); cout << t;`,
    "110chanxch");
  await expectOut(
    `string_view sv = "a,b,c"; cout << sv.find_first_of(",") << sv.find_last_of(",") << sv.find_first_not_of("ab") << sv.find_last_not_of("c");`,
    "1313");
});

/* ---------------- string と string_view の混在 ---------------- */
test("x3 string: string_view との比較・連結・代入", async () => {
  await expectOut(
    `string s = "abc"; string_view sv = "abc"; cout << (s == sv) << (sv < "abd"); s += sv; cout << s; string t; t = sv; cout << t;`,
    "11abcabcabc");
});

/* ---------------- multi系（順序付き・unordered） ---------------- */
test("x3 multimap/multiset: 重複キー・count・equal_range・erase", async () => {
  await expectOut(
    `multimap<int, int> m; m.insert({1, 100}); m.insert({1, 101}); m.insert({0, 5}); cout << m.size() << m.count(1); for (auto& p : m) cout << p.first << ":" << p.second << ",";`,
    "320:5,1:100,1:101,");
  await expectOut(
    `multiset<int> s = {3, 1, 3, 2, 1}; for (int x : s) cout << x; cout << s.count(1) << s.count(3); cout << s.erase(1) << s.size();`,
    "112332223");
  await expectErr(`multimap<int, int> m; cout << m.at(1);`, /説明に対応していません|未対応/);
});

test("x3 unordered_multi: 等価グループの順序（ハッシュ速度依存）", async () => {
  // 整数キー（高速ハッシュ）: グループは新しい順。
  await expectOut(
    `unordered_multimap<int, int> m; m.insert({1, 100}); m.insert({14, 200}); m.insert({1, 101}); m.insert({27, 300}); m.insert({1, 102}); for (auto& p : m) cout << p.first << ":" << p.second << " "; cout << m.bucket_count();`,
    "27:300 14:200 1:102 1:101 1:100 13");
  // 文字列キー（低速ハッシュ、要素数20以下）: 先頭の等価要素の直後へ入る。
  await expectOut(
    `unordered_multimap<string, int> m; m.insert({"x", 1}); m.insert({"x", 2}); m.insert({"x", 3}); for (auto& p : m) cout << p.second << " ";`,
    "1 3 2 ");
  await expectOut(
    `unordered_multimap<int, int> g; for (int i = 0; i < 20; i++) g.insert({i % 5, i}); cout << g.count(2) << g.erase(2) << g.size();`,
    "4416");
  await expectOut(
    `unordered_multiset<int> a = {1, 1, 2}; unordered_multiset<int> b = {1, 2, 2}; cout << (a == b); unordered_multiset<int> c = {2, 1, 1}; cout << (a == c);`,
    "01");
});

/* ---------------- 後期修正（イテレータ型宣言・tie・emplace転送） ---------------- */
test("x3 イテレータ型の宣言（string_view／local_iterator）", async () => {
  await expectOut(
    `string_view sv = "abc"; string_view::iterator it = sv.begin(); cout << *it; string_view::const_reverse_iterator r = sv.crbegin(); cout << *r;`,
    "ac");
  await expectOut(
    `unordered_map<string, int> m{{"a", 1}, {"b", 2}}; unordered_map<string, int>::local_iterator it = m.begin(0); cout << (it == m.end(0));`,
    "1");
  await expectOut(
    `int arr[3] = {1, 2, 3}; span<int> sp = arr; cout << sp.size_bytes();`,
    "12");
});

test("x3 tie の逐次代入と optional::emplace の引数転送", async () => {
  // libstdc++ の tuple 代入は要素順に進むため、別名の自己代入が見える。
  await expectOut(
    `int c = 1, d = 2; tie(c, d) = tie(d, c); cout << c << d;`,
    "22");
  await expectOut(
    `optional<string> o = "abc"; o.emplace(3, 'x'); cout << *o;`,
    "xxx");
  await expectOut(
    `stack<int> st; int extra[] = {4, 5}; st.push_range(extra); cout << st.top() << st.size();`,
    "52");
});

/* ---------------- 値意味論（段階1） ---------------- */
test("x3 値意味論: コピー独立性・比較・代入", async () => {
  await expectOut(
    `map<int, int> a = {{1, 1}}; auto b = a; b[2] = 2; cout << a.size() << b.size(); map<int, int> c = {{1, 1}}; cout << (a < b) << (a == c); deque<int> d = {1, 2}; auto e = d; e.push_back(3); cout << d.size() << e.size();`,
    "121123");
  await expectOut(
    `unordered_map<int, int> a = {{1, 1}, {2, 2}}; unordered_map<int, int> b = {{2, 2}, {1, 1}}; cout << (a == b); set<int> s = {3, 1, 2}; set<int> s2 = {1, 2, 3}; cout << (s == s2);`,
    "11");
});
