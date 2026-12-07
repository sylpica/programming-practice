// B98 クラスタB 家族3：C++ クラス型変数呼び出しの引用文逐語是正
// （F22-CFAM-01、P3）。バッチ97の引用文 "'x' cannot be used as a
// function" はスカラー等では実 g++ 13.3 と一致するが、クラス型では
// 実文言 "no match for call to '(TYPE) (ARGS)'" と異なることへの是正。
// オラクル：実 g++ 13.3.0（本ファイルの期待値は全て実測）。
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
const runLang = async (id, code) => {
  const d = await ready(id);
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const msg = async (id, code) => String(errOf(await runLang(id, code))?.message ?? "");

test("B98 F22-CFAM-01: C++ クラス型変数の呼び出しは g++ の no match 文言で止める", async () => {
  const cases = [
    ['#include <string>\nint main(){std::string s="a"; s(); return 0;}', "no match for call to '(std::string {aka std::__cxx11::basic_string<char>}) ()'"],
    ['#include <string>\nint main(){std::string s="a"; s(1); return 0;}', "no match for call to '(std::string {aka std::__cxx11::basic_string<char>}) (int)'"],
    ['#include <string>\nint main(){std::string s="a"; s(1, 2.5); return 0;}', "no match for call to '(std::string {aka std::__cxx11::basic_string<char>}) (int, double)'"],
    ['#include <vector>\nint main(){std::vector<int> v; v(); return 0;}', "no match for call to '(std::vector<int>) ()'"],
    ['#include <vector>\n#include <string>\nint main(){std::vector<std::string> v; v(); return 0;}', "no match for call to '(std::vector<std::__cxx11::basic_string<char> >) ()'"],
    ['#include <map>\nint main(){std::map<int,int> m; m(); return 0;}', "no match for call to '(std::map<int, int>) ()'"],
    ['#include <map>\n#include <string>\nint main(){std::map<std::string,int> m; m(); return 0;}', "no match for call to '(std::map<std::__cxx11::basic_string<char>, int>) ()'"],
    ['#include <vector>\nint main(){std::vector<std::vector<int>> v; v(); return 0;}', "no match for call to '(std::vector<std::vector<int> >) ()'"],
    ['#include <array>\nint main(){std::array<int,3> a; a(); return 0;}', "no match for call to '(std::array<int, 3>) ()'"],
    ['#include <utility>\nint main(){std::pair<int,int> p; p(); return 0;}', "no match for call to '(std::pair<int, int>) ()'"],
    ['#include <set>\nint main(){std::set<int> st; st(); return 0;}', "no match for call to '(std::set<int>) ()'"],
    ['#include <optional>\nint main(){std::optional<int> o; o(); return 0;}', "no match for call to '(std::optional<int>) ()'"],
    ['#include <tuple>\nint main(){std::tuple<int,double> t; t(); return 0;}', "no match for call to '(std::tuple<int, double>) ()'"],
    ['#include <string_view>\nint main(){std::string_view sv="a"; sv(); return 0;}', "no match for call to '(std::string_view {aka std::basic_string_view<char>}) ()'"],
    ['#include <vector>\nint main(){std::vector<int> v; std::vector<int>::iterator it=v.begin(); it(); return 0;}', "no match for call to '(std::vector<int>::iterator) ()'"],
  ];
  for (const [code, frag] of cases) {
    const m = await msg("cpp", code);
    assert.ok(m.includes("変数であり、関数として呼び出せません"), `${code} => ${m}`);
    assert.ok(m.includes(frag), `${code}\n  expect: ${frag}\n  actual: ${m}`);
    assert.ok(!m.includes("cannot be used as a function"), `${code} => ${m}`);
  }
});

test("B98 F22-CFAM-01: 引数形（リテラル／変数／式）の g++ 正規形", async () => {
  const cases = [
    ['#include <string>\nint main(){std::string s="a"; s("x"); return 0;}', "(const char [2])'"],
    ['#include <string>\nint main(){std::string s="a"; std::string t="b"; s(t); return 0;}', "(std::string&)'"],
    ['#include <string>\nint main(){std::string s="a"; int n=1; s(n); return 0;}', "(int&)'"],
    ['#include <string>\nint main(){std::string s="a"; long l=1; s(l); return 0;}', "(long int&)'"],
    ['#include <string>\nint main(){std::string s="a"; char c=\'x\'; s(c); return 0;}', "(char&)'"],
    ['#include <string>\nint main(){std::string s="a"; s(\'c\'); s(true); return 0;}', "(char)'"],
    ['#include <string>\nint main(){std::string s="a"; int* p=nullptr; s(p); return 0;}', "(int*&)'"],
    ['#include <string>\nint main(){std::string s="a"; s(1+2); return 0;}', "(int)'"],
    ['#include <string>\nint main(){std::string s="a"; char buf[4]; s(buf); return 0;}', "(char [4])'"],
    ['#include <vector>\nint main(){std::vector<int> v; v(1); return 0;}', "no match for call to '(std::vector<int>) (int)'"],
    ['#include <string>\nint main(){std::string s="a"; s(nullptr); return 0;}', "(std::nullptr_t)'"],
    ['#include <deque>\nint main(){std::deque<int> d; d(); return 0;}', "no match for call to '(std::deque<int>) ()'"],
    ['#include <unordered_map>\n#include <string>\nint main(){std::unordered_map<std::string,int> m; m(); return 0;}', "no match for call to '(std::unordered_map<std::__cxx11::basic_string<char>, int>) ()'"],
    ['#include <stack>\nint main(){std::stack<int> st; st(); return 0;}', "no match for call to '(std::stack<int>) ()'"],
    ['#include <variant>\nint main(){std::variant<int,double> v; v(); return 0;}', "no match for call to '(std::variant<int, double>) ()'"],
    ['#include <queue>\nint main(){std::priority_queue<int> q; q(); return 0;}', "no match for call to '(std::priority_queue<int>) ()'"],
  ];
  for (const [code, frag] of cases) {
    const m = await msg("cpp", code);
    assert.ok(m.includes(frag), `${code}\n  expect: ${frag}\n  actual: ${m}`);
  }
});

test("B98 F22-CFAM-01 フィニッシャー: 引数変換の残存4形＋同根表面を g++ 正規綴りへ是正", async () => {
  // 検証レーン残存4形（short 変数／short キャスト／long long 変数／
  // 1LL リテラル）＋同根表面。期待値は全て実 g++ 13.3 実測。
  const cases = [
    // 残存4形
    ['#include <string>\nint main(){std::string s="a"; short sh=1; s(sh); return 0;}', "(short int&)'"],
    ['#include <string>\nint main(){std::string s="a"; s((short)1); return 0;}', "(short int)'"],
    ['#include <string>\nint main(){std::string s="a"; long long ll=1; s(ll); return 0;}', "(long long int&)'"],
    ['#include <string>\nint main(){std::string s="a"; s(1LL); return 0;}', "(long long int)'"],
    // 変数形（別綴り・符号付き／なし）
    ['#include <string>\nint main(){std::string s="a"; signed short sh=1; s(sh); return 0;}', "(short int&)'"],
    ['#include <string>\nint main(){std::string s="a"; short int sh=1; s(sh); return 0;}', "(short int&)'"],
    ['#include <string>\nint main(){std::string s="a"; unsigned short us=1; s(us); return 0;}', "(short unsigned int&)'"],
    ['#include <string>\nint main(){std::string s="a"; unsigned int u=1; s(u); return 0;}', "(unsigned int&)'"],
    ['#include <string>\nint main(){std::string s="a"; unsigned u=1; s(u); return 0;}', "(unsigned int&)'"],
    ['#include <string>\nint main(){std::string s="a"; signed int n=1; s(n); return 0;}', "(int&)'"],
    ['#include <string>\nint main(){std::string s="a"; signed long l=1; s(l); return 0;}', "(long int&)'"],
    ['#include <string>\nint main(){std::string s="a"; long int l=1; s(l); return 0;}', "(long int&)'"],
    ['#include <string>\nint main(){std::string s="a"; unsigned long ul=1; s(ul); return 0;}', "(long unsigned int&)'"],
    ['#include <string>\nint main(){std::string s="a"; signed long long ll=1; s(ll); return 0;}', "(long long int&)'"],
    ['#include <string>\nint main(){std::string s="a"; unsigned long long ull=1; s(ull); return 0;}', "(long long unsigned int&)'"],
    ['#include <string>\nint main(){std::string s="a"; signed char sc=1; s(sc); return 0;}', "(signed char&)'"],
    ['#include <string>\nint main(){std::string s="a"; unsigned char uc=1; s(uc); return 0;}', "(unsigned char&)'"],
    ['#include <string>\nint main(){std::string s="a"; long double ld=1.5; s(ld); return 0;}', "(long double&)'"],
    ['#include <string>\nint main(){std::string s="a"; short* p=nullptr; s(p); return 0;}', "(short int*&)'"],
    ['#include <string>\nlong long g=1;\nint main(){std::string s="a"; s(g); return 0;}', "(long long int&)'"],
    ['#include <string>\nint main(){std::string s="a"; for(long long ll=0; ll<1; ll++){ s(ll); } return 0;}', "(long long int&)'"],
    ['#include <string>\nint main(){std::string s="a"; long long a1=1, a2=2; s(a2); return 0;}', "(long long int&)'"],
    // リテラル形
    ['#include <string>\nint main(){std::string s="a"; s(1u); return 0;}', "(unsigned int)'"],
    ['#include <string>\nint main(){std::string s="a"; s(1ll); return 0;}', "(long long int)'"],
    ['#include <string>\nint main(){std::string s="a"; s(0xFFFFFFFF); return 0;}', "(unsigned int)'"],
    ['#include <string>\nint main(){std::string s="a"; s(0x1FLL); return 0;}', "(long long int)'"],
    // キャスト形
    ['#include <string>\nint main(){std::string s="a"; s((unsigned short)1); return 0;}', "(short unsigned int)'"],
    ['#include <string>\nint main(){std::string s="a"; s((unsigned int)1); return 0;}', "(unsigned int)'"],
    ['#include <string>\nint main(){std::string s="a"; unsigned long ul=1; s((unsigned long)ul); return 0;}', "(long unsigned int)'"],
    ['#include <string>\nint main(){std::string s="a"; s((signed char)1); return 0;}', "(signed char)'"],
    ['#include <string>\nint main(){std::string s="a"; s((unsigned char)1); return 0;}', "(unsigned char)'"],
    // 式形（二項／後置）
    ['#include <string>\nint main(){std::string s="a"; long long ll=1; s(ll+1); return 0;}', "(long long int)'"],
    ['#include <string>\nint main(){std::string s="a"; unsigned long long ull=1; s(ull+1); return 0;}', "(long long unsigned int)'"],
    ['#include <string>\nint main(){std::string s="a"; long long ll=1; unsigned long ul=1; s(ll+ul); return 0;}', "(long long unsigned int)'"],
    ['#include <string>\nint main(){std::string s="a"; long l=1; unsigned int u=1; s(l+u); return 0;}', "(long int)'"],
    ['#include <string>\nint main(){std::string s="a"; short sh=1; s(sh++); return 0;}', "(short int)'"],
    ['#include <string>\nint main(){std::string s="a"; long long ll=1; s(ll++); return 0;}', "(long long int)'"],
    // レシーバのテンプレート引数形
    ['#include <vector>\nint main(){std::vector<unsigned int> v; v(); return 0;}', "no match for call to '(std::vector<unsigned int>) ()'"],
    ['#include <vector>\nint main(){std::vector<short> v; v(); return 0;}', "no match for call to '(std::vector<short int>) ()'"],
    ['#include <vector>\nint main(){std::vector<long long> v; v(); return 0;}', "no match for call to '(std::vector<long long int>) ()'"],
    ['#include <vector>\nint main(){std::vector<unsigned long long> v; v(); return 0;}', "no match for call to '(std::vector<long long unsigned int>) ()'"],
    ['#include <utility>\nint main(){std::pair<short,unsigned long> p; p(); return 0;}', "no match for call to '(std::pair<short int, long unsigned int>) ()'"],
    ['#include <map>\nint main(){std::map<unsigned long,int> m; m(); return 0;}', "no match for call to '(std::map<long unsigned int, int>) ()'"],
    ['#include <array>\nint main(){std::array<unsigned long,3> a; a(); return 0;}', "no match for call to '(std::array<long unsigned int, 3>) ()'"],
    ['#include <vector>\nint main(){std::vector<long long> v; std::vector<long long>::iterator it=v.begin(); it(); return 0;}', "no match for call to '(std::vector<long long int>::iterator) ()'"],
    // コンテナ変数引数形
    ['#include <string>\n#include <vector>\nint main(){std::string s="a"; std::vector<short> v; s(v); return 0;}', "(std::vector<short int>&)'"],
    ['#include <string>\n#include <vector>\nint main(){std::string s="a"; std::vector<unsigned long> v; s(v); return 0;}', "(std::vector<long unsigned int>&)'"],
    ['#include <string>\n#include <vector>\nint main(){std::string s="a"; std::vector<long long> v; s(v); return 0;}', "(std::vector<long long int>&)'"],
    // 範囲 for 変数形
    ['#include <string>\n#include <vector>\nint main(){std::string s="a"; std::vector<int> v={1}; for(long long x : v){ s(x); } return 0;}', "(long long int&)'"],
    ['#include <string>\n#include <vector>\nint main(){std::string s="a"; std::vector<int> v={1}; for(short x : v){ s(x); } return 0;}', "(short int&)'"],
    ['#include <string>\n#include <vector>\nint main(){std::string s="a"; std::vector<int> v={1}; for(unsigned long x : v){ s(x); } return 0;}', "(long unsigned int&)'"],
    ['#include <string>\n#include <vector>\nint main(){std::string s="a"; std::vector<long long> v={1}; for(unsigned long long x : v){ s(x); } return 0;}', "(long long unsigned int&)'"],
  ];
  for (const [code, frag] of cases) {
    const m = await msg("cpp", code);
    assert.ok(m.includes(frag), `${code}\n  expect: ${frag}\n  actual: ${m}`);
  }
});

test("B98 F22-CFAM-01 フィニッシャー 隣接保持: 変換不能形はフォールバック、未確定形は未対応のまま", async () => {
  // ull/llu リテラルは変換層で ((unsigned long)N) のキャスト形へ落ち
  // 明示キャストと区別できないため、推測文言を作らず従来文言のまま。
  for (const code of [
    '#include <string>\nint main(){std::string s="a"; s(1ull); return 0;}',
    '#include <string>\nint main(){std::string s="a"; s(1ul); return 0;}',
    '#include <string>\nint main(){std::string s="a"; s((unsigned long)1); return 0;}',
    '#include <string>\nint main(){std::string s="a"; s(1ull+1); return 0;}',
  ]) {
    const m = await msg("cpp", code);
    assert.ok(m.includes("'s' cannot be used as a function"), `${code} => ${m}`);
    assert.ok(!m.includes("no match for call"), `${code} => ${m}`);
  }
  // 未確定形は前後とも未対応停止のまま（誤値化しない）。
  for (const [code, frag] of [
    ['#include <string>\nint main(){std::string s="a"; s((long long)1); return 0;}', "キャストのこの形式は未対応です：long long"],
    ['#include <string>\nint main(){std::string s="a"; s((unsigned long long)1); return 0;}', "キャストのこの形式は未対応です：unsigned long long"],
    ['#include <string>\nint main(){std::string s="a"; s((long double)1); return 0;}', "キャストのこの形式は未対応です：long double"],
    ['#include <string>\nint main(){std::string s="a"; const int n=1; s(n); return 0;}', "この宣言・型推論はモデルで未対応です：const"],
    ['int main(){long long int ll=1; return (int)ll;}', "型 long long int は未対応です"],
  ]) {
    const m = await msg("cpp", code);
    assert.ok(m.includes(frag), `${code}\n  expect: ${frag}\n  actual: ${m}`);
    assert.ok(!m.includes("no match for call"), `${code} => ${m}`);
  }
});

test("B98 F22-CFAM-01 隣接保持: スカラー／ポインタ／配列／enum は従来文言、C は従来文言、正常形は受理", async () => {
  for (const [code, frag] of [
    ['int main(){int x=1; x(); return 0;}', "'x' cannot be used as a function"],
    ['int main(){bool b=true; b(); return 0;}', "'b' cannot be used as a function"],
    ['int main(){int a[3]; a(); return 0;}', "'a' cannot be used as a function"],
    ['int main(){int* p=nullptr; p(); return 0;}', "'p' cannot be used as a function"],
    ['int main(){for(int i=0;i<3;i++){ i(); } return 0;}', "'i' cannot be used as a function"],
  ]) {
    const m = await msg("cpp", code);
    assert.ok(m.includes(frag), `${code} => ${m}`);
    assert.ok(!m.includes("no match for call"), `${code} => ${m}`);
  }
  // C は従来文言のまま
  const mc = await msg("c", "int main(){int x=1; x(); return 0;}");
  assert.ok(mc.includes("called object 'x' is not a function or function pointer"), mc);
  // ループ変数のクラス型もクラス型文言
  const ml = await msg("cpp", '#include <string>\nint main(){for(std::string s;;){ s(); } return 0;}');
  assert.ok(ml.includes("no match for call to '(std::string {aka std::__cxx11::basic_string<char>}) ()'"), ml);
  // 正常形は受理
  const ok = await runLang("cpp", '#include <string>\nint main(){std::string s="a"; return (int)s.size();}');
  assert.equal(errOf(ok), null, String(errOf(ok)?.message));
});
