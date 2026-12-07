// B99 クラスタB 家族 CFAM：F23-CFAM-01（前置 ++/-- 引数形の変換誤り）
// と F23-CFAM-02（連想コンテナ iterator レシーバの aka 展開欠落）の是正。
// オラクル：実 g++ 13.3.0（期待値は全て実測。証跡 fix99-b-gpp-oracle*.txt）。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const msg = async (code) => {
  const d = await ready("cpp");
  const r = await d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
  return String(errOf(r)?.message ?? "");
};
const S = (inner) => `no match for call to '(std::string {aka std::__cxx11::basic_string<char>}) (${inner})'`;

test("B99 F23-CFAM-01: 前置 ++/-- 引数形は型畳みせず参照 & を付ける", async () => {
  const cases = [
    ['#include <string>\nint main(){std::string s="a"; long long ll=1; s(++ll); return 0;}', S("long long int&")],
    ['#include <string>\nint main(){std::string s="a"; long long ll=1; s(--ll); return 0;}', S("long long int&")],
    ['#include <string>\nint main(){std::string s="a"; unsigned long long ull=1; s(--ull); return 0;}', S("long long unsigned int&")],
    ['#include <string>\nint main(){std::string s="a"; short sh=1; s(++sh); return 0;}', S("short int&")],
    ['#include <string>\nint main(){std::string s="a"; int i=1; s(++i); return 0;}', S("int&")],
    ['#include <string>\nint main(){std::string s="a"; double d=1; s(++d); return 0;}', S("double&")],
    ['#include <string>\nint main(){std::string s="a"; char c=1; s(++c); return 0;}', S("char&")],
    ['#include <string>\nint main(){std::string s="a"; float f=1; s(++f); return 0;}', S("float&")],
    ['#include <string>\nint main(){std::string s="a"; long l=1; s(++l); return 0;}', S("long int&")],
  ];
  for (const [code, frag] of cases) {
    const m = await msg(code);
    assert.ok(m.includes(frag), `${frag} <= ${m}`);
  }
});

test("B99 F23-CFAM-01 隣接保持: 後置形は prvalue のまま（& を付けない）", async () => {
  const m1 = await msg('#include <string>\nint main(){std::string s="a"; long long ll=1; s(ll++); return 0;}');
  assert.ok(m1.includes(S("long long int")), m1);
  assert.ok(!m1.includes("long long int&"), m1);
  const m2 = await msg('#include <string>\nint main(){std::string s="a"; short sh=1; s(sh++); return 0;}');
  assert.ok(m2.includes(S("short int")), m2);
  assert.ok(!m2.includes("short int&"), m2);
});

test("B99 F23-CFAM-02: 連想コンテナ iterator レシーバは aka 展開する", async () => {
  const cases = [
    ['#include <map>\nint main(){std::map<int,int> m; std::map<int,int>::iterator it=m.begin(); it(); return 0;}',
     "no match for call to '(std::map<int, int>::iterator {aka std::_Rb_tree<int, std::pair<const int, int>, std::_Select1st<std::pair<const int, int> >, std::less<int>, std::allocator<std::pair<const int, int> > >::iterator}) ()'"],
    ['#include <map>\nint main(){std::map<int,int> m; std::map<int,int>::const_iterator it=m.begin(); it(); return 0;}',
     "no match for call to '(std::map<int, int>::const_iterator {aka std::_Rb_tree<int, std::pair<const int, int>, std::_Select1st<std::pair<const int, int> >, std::less<int>, std::allocator<std::pair<const int, int> > >::const_iterator}) ()'"],
    ['#include <set>\nint main(){std::set<int> st; std::set<int>::iterator it=st.begin(); it(); return 0;}',
     "no match for call to '(std::set<int>::iterator {aka std::_Rb_tree<int, int, std::_Identity<int>, std::less<int>, std::allocator<int> >::const_iterator}) ()'"],
    ['#include <unordered_map>\nint main(){std::unordered_map<int,int> m; std::unordered_map<int,int>::iterator it=m.begin(); it(); return 0;}',
     "no match for call to '(std::unordered_map<int, int>::iterator {aka std::__detail::_Insert_base<int, std::pair<const int, int>, std::allocator<std::pair<const int, int> >, std::__detail::_Select1st, std::equal_to<int>, std::hash<int>, std::__detail::_Mod_range_hashing, std::__detail::_Default_ranged_hash, std::__detail::_Prime_rehash_policy, std::__detail::_Hashtable_traits<false, false, true> >::iterator}) ()'"],
    ['#include <unordered_set>\nint main(){std::unordered_set<int> st; std::unordered_set<int>::iterator it=st.begin(); it(); return 0;}',
     "no match for call to '(std::unordered_set<int>::iterator {aka std::__detail::_Insert_base<int, int, std::allocator<int>, std::__detail::_Identity, std::equal_to<int>, std::hash<int>, std::__detail::_Mod_range_hashing, std::__detail::_Default_ranged_hash, std::__detail::_Prime_rehash_policy, std::__detail::_Hashtable_traits<false, true, true> >::iterator}) ()'"],
    ['#include <map>\nint main(){std::multimap<int,int> m; std::multimap<int,int>::iterator it=m.begin(); it(); return 0;}',
     "no match for call to '(std::multimap<int, int>::iterator {aka std::_Rb_tree<int, std::pair<const int, int>, std::_Select1st<std::pair<const int, int> >, std::less<int>, std::allocator<std::pair<const int, int> > >::iterator}) ()'"],
    ['#include <set>\nint main(){std::multiset<int> st; std::multiset<int>::iterator it=st.begin(); it(); return 0;}',
     "no match for call to '(std::multiset<int>::iterator {aka std::_Rb_tree<int, int, std::_Identity<int>, std::less<int>, std::allocator<int> >::const_iterator}) ()'"],
    ['#include <unordered_map>\nint main(){std::unordered_multimap<int,int> m; std::unordered_multimap<int,int>::iterator it=m.begin(); it(); return 0;}',
     "no match for call to '(std::unordered_multimap<int, int>::iterator {aka std::__detail::_Insert_base<int, std::pair<const int, int>, std::allocator<std::pair<const int, int> >, std::__detail::_Select1st, std::equal_to<int>, std::hash<int>, std::__detail::_Mod_range_hashing, std::__detail::_Default_ranged_hash, std::__detail::_Prime_rehash_policy, std::__detail::_Hashtable_traits<false, false, false> >::iterator}) ()'"],
    ['#include <unordered_set>\nint main(){std::unordered_multiset<int> st; std::unordered_multiset<int>::iterator it=st.begin(); it(); return 0;}',
     "no match for call to '(std::unordered_multiset<int>::iterator {aka std::__detail::_Insert_base<int, int, std::allocator<int>, std::__detail::_Identity, std::equal_to<int>, std::hash<int>, std::__detail::_Mod_range_hashing, std::__detail::_Default_ranged_hash, std::__detail::_Prime_rehash_policy, std::__detail::_Hashtable_traits<false, true, false> >::iterator}) ()'"],
    ['#include <map>\nint main(){std::map<int,int> m; std::map<int,int>::reverse_iterator it=m.rbegin(); it(); return 0;}',
     "no match for call to '(std::map<int, int>::reverse_iterator {aka std::reverse_iterator<std::_Rb_tree_iterator<std::pair<const int, int> > >}) ()'"],
    ['#include <unordered_map>\nint main(){std::unordered_map<int,int> m; std::unordered_map<int,int>::local_iterator it=m.begin(0); it(); return 0;}',
     "no match for call to '(std::unordered_map<int, int>::local_iterator {aka std::_Hashtable<int, std::pair<const int, int>, std::allocator<std::pair<const int, int> >, std::__detail::_Select1st, std::equal_to<int>, std::hash<int>, std::__detail::_Mod_range_hashing, std::__detail::_Default_ranged_hash, std::__detail::_Prime_rehash_policy, std::__detail::_Hashtable_traits<false, false, true> >::local_iterator}) ()'"],
  ];
  for (const [code, frag] of cases) {
    const m = await msg(code);
    assert.ok(m.includes(frag), `${frag} <= ${m}`);
  }
});

test("B99 F23-CFAM-02 隣接保持: vector／string iterator は aka なしの従来形のまま", async () => {
  const mv = await msg('#include <vector>\nint main(){std::vector<int> v; std::vector<int>::iterator it=v.begin(); it(); return 0;}');
  assert.ok(mv.includes("no match for call to '(std::vector<int>::iterator) ()'"), mv);
  const ms = await msg('#include <string>\nint main(){std::string s; std::string::iterator it=s.begin(); it(); return 0;}');
  assert.ok(ms.includes("no match for call to '(std::__cxx11::basic_string<char>::iterator) ()'"), ms);
});
