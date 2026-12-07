// バッチ53 CFAM-CC（C／C++）修正レーンの回帰テスト。
// 期待値はすべて実コンパイラ（gcc／g++ 13.3.0、-std=c17／-std=c++23）
// の実走と ISO C17／C++23・cppreference の一次情報に基づく。
// CFAM-CC-01: C++ cppScalarCall の未確定引数ガードが管轄外の自由関数
//   （printf／sprintf／未定義関数／個数不正）まで飲み込んでいた。
// CFAM-CC-02: C++ 単項 * の被演算子の二重評価（*p++ 等が2回進む）。
// CFAM-CC-03: シフト演算子の結果型は左被演算子の整数昇格型のみで
//   決まる（C17 6.5.7）。C の負数左シフトは UB。
// CFAM-CC-04: u 接尾辞の型ラダー（unsigned int → unsigned long）。
// CFAM-CC-05: 文字列リテラル "++"／"--" を前置演算子と誤認。
// CFAM-CC-06: ヌルポインタ定数は値 0 の整数定数式だけ（0.0・変数の
//   0・一般整数は制約違反）。三項 0 ? p : 0・定数式 1 - 1・'\0' は正規形。
// CFAM-CC-07: mbrlen の戻り型は size_t（"unsigned long"）。
// CFAM-CC-08: ldiv_t／lldiv_t／imaxdiv_t のメンバ型。
// CFAM-CC-09: <bit> 計数系・gcd・<cctype> の戻り型は int／共通型。
// CFAM-CC-10: std::format は string_view を書式化できる。
// CFAM-CC-11: 0o 接頭辞・C の using・不正な using 123; は受理しない。
// CFAM-CC-12: cmp_*／gcd／lcm／<bit>／midpoint の標準型制約。
// CFAM-CC-13: C リファレンス使用例の UB・不規定評価順の是正。
// CFAM-CC-14: C++ リファレンスの虚偽 unsupported 是正と fread／fwrite 例。
// CFAM-CC-15: isw* の returns 文面は「0 以外」。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { applyAdvancedEngine as applyC } from "../js/types/c/advanced-engine.js";
import { applyAdvancedEngine as applyCpp } from "../js/types/cpp/advanced-engine.js";

const defs = {};
const catalogs = {};
const run = async (lang, code) => {
  if (!defs[lang]) {
    const d = getDefinition(lang);
    const adv = await loadAdvanced(d);
    const merged = mergeCatalog(d, adv);
    if (lang === "c") applyC(d, merged);
    if (lang === "cpp") applyCpp(d, merged);
    d.reference = merged.reference;
    defs[lang] = d;
    catalogs[lang] = merged;
  }
  const d = defs[lang];
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (lang, code, expected) => {
  const r = await run(lang, code);
  assert.deepEqual(errors(r), [], `${code} -> errors`);
  assert.deepEqual(outputs(r), [expected], code);
};
const expectErr = async (lang, code) => {
  const r = await run(lang, code);
  assert.ok(errors(r).length > 0, `${code} -> should stop, got ${JSON.stringify(outputs(r))}`);
};

test("CC-01: 未確定値を含む printf／sprintf が C++ でも実行される", async () => {
  const r = await run("cpp", `#include <cstdio>\n#include <cstdlib>\nint main(){ int r = rand(); printf("hello %d\\n", r); return 0; }`);
  assert.deepEqual(errors(r), []);
  assert.ok(outputs(r)[0].startsWith("hello 実行時に決まる"), outputs(r));
  const r2 = await run("cpp", `int main(){ char b[32]; int r = rand(); sprintf(b, "%d", r); printf("%s", b); return 0; }`);
  assert.deepEqual(errors(r2), []);
  assert.ok(outputs(r2)[0].includes("実行時に決まる"), outputs(r2));
});

test("CC-01: 未定義関数と引数個数不正は未知値でも受理しない", async () => {
  await expectErr("cpp", `int main(){ int r = rand(); int y = totally_fake_func(r); return 0; }`);
  await expectErr("cpp", `int main(){ int r = rand(); double y = std::sqrt(r, 1, 2); return 0; }`);
  // 管轄関数の正規形は従来どおり未確定値を伝播する
  const r = await run("cpp", `int main(){ int r = rand(); double y = std::sqrt(r); printf("%f", y); return 0; }`);
  assert.deepEqual(errors(r), []);
  assert.ok(outputs(r)[0].includes("実行時に決まる"), outputs(r));
});

test("CC-02: *p++／*++p／*p--／*--p は1回だけ進む（読み取り）", async () => {
  await expectOut("cpp", `int main(){ int a[3]={10,20,30}; int *p=a; int x=*p++; printf("%d %d", x, *p); return 0; }`, "10 20");
  await expectOut("cpp", `int main(){ int a[3]={10,20,30}; int *p=a; int x=*++p; printf("%d %d", x, *p); return 0; }`, "20 20");
  await expectOut("cpp", `int main(){ int a[3]={10,20,30}; int *p=a+2; int x=*p--; printf("%d %d", x, *p); return 0; }`, "30 20");
  await expectOut("cpp", `int main(){ int a[3]={10,20,30}; int *p=a+2; int x=*--p; printf("%d %d", x, *p); return 0; }`, "20 20");
});

test("CC-02: *p++ = v／*(p += 1) = v／*it++ = v は1回だけ進む（書き込み）", async () => {
  await expectOut("cpp", `int main(){ int a[3]={10,20,30}; int *p=a; *p++ = 99; std::cout << a[0] << " " << a[1] << " " << *p; return 0; }`, "99 20 20");
  await expectOut("cpp", `int main(){ int a[4]={10,20,30,40}; int *p=a; *(p += 1) = 99; printf("%d %d %d %d", a[0], a[1], a[2], *p); return 0; }`, "10 99 30 99");
  await expectOut("cpp", `int main(){ std::vector<int> v={10,20,30}; auto it=v.begin(); *it++ = 99; std::cout << v[0] << " " << v[1] << " " << *it; return 0; }`, "99 20 20");
  await expectOut("cpp", `int main(){ std::vector<int> v={10,20,30}; auto it=v.begin(); *(it += 1) = 99; std::cout << v[0] << " " << v[1] << " " << *it; return 0; }`, "10 99 99");
});

test("CC-03: シフトの結果型・幅は左被演算子の昇格型で決まる", async () => {
  for (const lang of ["c", "cpp"]) {
    await expectOut(lang, `int main(){ printf("%zu", sizeof(1 << 1L)); return 0; }`.replace("int main()", lang === "c" ? "int main(void)" : "int main()"), "4");
    await expectOut(lang, `int main(){ int x = -8; printf("%d %d", x >> 1u, (-8 >> 1u) < 0); return 0; }`.replace("int main()", lang === "c" ? "int main(void)" : "int main()"), "-4 1");
    await expectOut(lang, `int main(){ unsigned int u = 0x80000000u; printf("%u", u << 1L); return 0; }`.replace("int main()", lang === "c" ? "int main(void)" : "int main()"), "0");
    await expectErr(lang, `int main(){ int x = 1; printf("%ld", x << 32L); return 0; }`.replace("int main()", lang === "c" ? "int main(void)" : "int main()"));
  }
  // C の負数左シフトは UB、C++ では 2 の補数で定義済み
  await expectErr("c", `int main(void){ int a = -1; printf("%d", a << 1); return 0; }`);
  await expectOut("cpp", `int main(){ int a = -1; printf("%d", a << 1); return 0; }`, "-2");
});

test("CC-04: u 接尾辞リテラルは UINT_MAX 超過で unsigned long になる", async () => {
  for (const lang of ["c", "cpp"]) {
    const main = lang === "c" ? "int main(void)" : "int main()";
    await expectOut(lang, `${main}{ printf("%zu %lu", sizeof(4294967296u), (unsigned long)4294967296u); return 0; }`, "8 4294967296");
    await expectOut(lang, `${main}{ unsigned long x = 5000000000u; printf("%lu", x); return 0; }`, "5000000000");
    await expectOut(lang, `${main}{ printf("%lu", 4294967296u); return 0; }`, "4294967296");
    await expectOut(lang, `${main}{ printf("%zu", sizeof(1u)); return 0; }`, "4");
  }
});

test("CC-05: 文字列リテラル \"++\"／\"--\" を式として読める", async () => {
  await expectOut("c", `int main(void){ printf("%s %s", "++", "--"); return 0; }`, "++ --");
  await expectOut("cpp", `int main(){ std::string s = "C++"; std::cout << s.ends_with("++"); return 0; }`, "1");
  // 前置演算子そのものは従来どおり
  await expectOut("c", `int main(void){ int i = 1; ++i; printf("%d", i); return 0; }`, "2");
});

test("CC-06: ヌルポインタ定数でない浮動小数点・変数・一般整数を誤受理しない", async () => {
  await expectErr("c", `int main(void){ int *p = 0.0; printf("%d", !p); return 0; }`);
  await expectErr("c", `int main(void){ int *p = (double)0; printf("%d", !p); return 0; }`);
  await expectErr("cpp", `int main(){ int *p = 0.0f; printf("%d", !p); return 0; }`);
  // バッチ53統合裁定：NULL 値と一般整数の等価・関係比較は、A6 の確定裁定
  // （gcc 13.3 実走で警告つき具体評価。CONV2-A6-01）が優先するため、
  // ヌルポインタ値との比較は具体評価する（p == 5 は 0、p < 5 は 1）。
  // CC-06 の是正はキャスト・初期化・代入とポインタ実体の比較側で存続する。
  await expectOut("c", `int main(void){ int *p = NULL; printf("%d", p == 5); return 0; }`, "0");
  await expectOut("c", `int main(void){ int *p = NULL; printf("%d", p < 5); return 0; }`, "1");
  await expectErr("c", `int main(void){ int x = 1; int *p = &x; int z = 0; printf("%d", p == z); return 0; }`);
});

test("CC-06: 正規のヌルポインタ定数形（三項・定数式・文字定数）は受理する", async () => {
  await expectOut("c", `int main(void){ int x = 5; int *p = &x; int *q = (0 ? p : 0); printf("%d", !q); return 0; }`, "1");
  await expectOut("c", `int main(void){ int x = 5; int *p = &x; int *q = (1 ? 0 : p); printf("%d", !q); return 0; }`, "1");
  await expectOut("c", `int main(void){ int *p = 1 - 1; printf("%d", !p); return 0; }`, "1");
  await expectOut("c", `int main(void){ int *p = '\\0'; printf("%d", !p); return 0; }`, "1");
  await expectOut("c", `int main(void){ int *p = 0; printf("%d %d", !p, p == 0); return 0; }`, "1 1");
});

test("CC-07: mbrlen は size_t として扱われる", async () => {
  await expectOut("c", `int main(void){ printf("%zu %d", mbrlen("A", 1, NULL), mbrlen("A", 0, NULL) < 0); return 0; }`, "1 0");
  await expectErr("c", `int main(void){ printf("%d", mbrlen("A", 1, NULL)); return 0; }`);
});

test("CC-08: div 系構造体のメンバ型が書式判定に反映される", async () => {
  await expectOut("c", `int main(void){ ldiv_t ld = ldiv(10L, -3L); printf("%ld %ld", ld.quot, ld.rem); return 0; }`, "-3 1");
  await expectOut("c", `int main(void){ lldiv_t ld = lldiv(10LL, -3LL); printf("%lld %lld", ld.quot, ld.rem); return 0; }`, "-3 1");
  await expectOut("c", `int main(void){ imaxdiv_t d = imaxdiv(10, -3); printf("%jd %jd", d.quot, d.rem); return 0; }`, "-3 1");
  await expectOut("cpp", `int main(){ std::ldiv_t ld = std::ldiv(10L, -3L); printf("%ld %ld", ld.quot, ld.rem); return 0; }`, "-3 1");
  await expectErr("c", `int main(void){ ldiv_t ld = ldiv(10L, -3L); printf("%d %d", ld.quot, ld.rem); return 0; }`);
});

test("CC-09: <bit> 計数系・gcd・<cctype> の戻り型", async () => {
  await expectOut("cpp", `int main(){ unsigned char c = 65; std::cout << std::popcount(c) << " " << std::bit_width(c); return 0; }`, "2 7");
  await expectOut("cpp", `int main(){ printf("%d", std::popcount(5u)); return 0; }`, "2");
  await expectOut("cpp", `int main(){ printf("%d", std::countl_zero(1u)); return 0; }`, "31");
  await expectOut("cpp", `int main(){ std::cout << std::gcd('a', 4); return 0; }`, "1");
  await expectOut("cpp", `int main(){ std::cout << std::boolalpha << std::isalpha('a'); return 0; }`, "1");
  await expectOut("cpp", `int main(){ printf("%d %d", std::isalpha('a'), std::isdigit('5')); return 0; }`, "1 1");
});

test("CC-10: std::format が string_view を書式化できる", async () => {
  await expectOut("cpp", `int main(){ std::string s = "hello"; std::string_view sv = s; std::cout << std::format("{}", sv); return 0; }`, "hello");
  await expectOut("cpp", `int main(){ std::string s = "hello"; std::string_view sv = s; std::cout << std::format("[{}:{}]", sv, sv.size()); return 0; }`, "[hello:5]");
});

test("CC-11: 0o 接頭辞・C の using・不正な using を受理しない", async () => {
  await expectErr("c", `int main(void){ int x = 0o77; printf("%d", x); return 0; }`);
  await expectErr("cpp", `int main(){ int x = 0O10; printf("%d", x); return 0; }`);
  await expectErr("c", `using namespace std;\nint main(void){ printf("%d", 1); return 0; }`);
  await expectErr("cpp", `using 123;\nint main(){ printf("%d", 1); return 0; }`);
  // 正規形は従来どおり
  await expectOut("c", `int main(void){ printf("%d", 077); return 0; }`, "63");
  await expectOut("cpp", `using namespace std;\nint main(){ cout << 1; return 0; }`, "1");
});

test("CC-12: cmp_*／gcd／lcm／<bit>／midpoint の型制約", async () => {
  await expectErr("cpp", `int main(){ std::cout << std::cmp_less('a', 1); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::cmp_equal(true, 1); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::gcd(true, 4); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::lcm(true, 4); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::popcount(5); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::popcount(-1); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::bit_width(5); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::has_single_bit(4); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::countl_zero(1); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::rotr(1, 1); return 0; }`);
  await expectErr("cpp", `int main(){ std::cout << std::midpoint(1, 2.5); return 0; }`);
  // 正規形は従来どおり
  await expectOut("cpp", `int main(){ std::cout << std::gcd(12, 18) << " " << std::lcm(4, 6) << " " << std::midpoint(3, 5) << " " << std::midpoint(1.5, 2.5); return 0; }`, "6 12 4 2");
  await expectOut("cpp", `int main(){ std::cout << std::popcount(5u) << " " << std::rotl(1u, 1) << " " << std::bit_ceil(5u); return 0; }`, "2 2 8");
  await expectOut("cpp", `int main(){ std::cout << std::cmp_less(1, 2); return 0; }`, "1");
});

test("CC-13: 是正した C リファレンス使用例が実 gcc と同じ出力を返す", async () => {
  const byName = (n) => catalogs.c.reference.find((x) => x.name === n);
  const cases = { modfl: "0.700000 3.000000", scanf: "1 7", fgetc: "65 66 -1", fseek: "51 4", remove: "0 -1", mbrlen: "1", wcstoll: "42", wcstoull: "42" };
  for (const [name, expected] of Object.entries(cases)) {
    const item = byName(name);
    assert.ok(item, name);
    const r = await run("c", item.example);
    assert.deepEqual(errors(r), [], `${name}: ${JSON.stringify(errors(r))}`);
    assert.deepEqual(outputs(r), [expected], name);
  }
});

test("CC-14: 実装済み4項目は supported で虚偽 caution が無い", async () => {
  for (const name of ["std::make_tuple", "std::tuple_cat", "std::nullopt", "std::make_optional"]) {
    const item = catalogs.cpp.reference.find((x) => x.name === name);
    assert.ok(item, name);
    assert.equal(item.status, "supported", name);
    assert.ok(!/未実装のため、実行できません/.test(item.caution || ""), name);
    const r = await run("cpp", item.example);
    assert.deepEqual(errors(r), [], `${name}: ${JSON.stringify(errors(r))}`);
  }
  for (const name of ["std::fread", "std::fwrite"]) {
    const item = catalogs.cpp.reference.find((x) => x.name === name);
    assert.ok(item, name);
    assert.ok(!/std::size_t n =/.test(item.example), name);
  }
});

test("CC-15: isw* 11項目の returns は「0 以外」と記載されている", async () => {
  for (const name of ["iswalpha", "iswblank", "iswcntrl", "iswdigit", "iswgraph", "iswlower", "iswprint", "iswpunct", "iswspace", "iswupper", "iswxdigit"]) {
    const item = catalogs.c.reference.find((x) => x.name === name);
    assert.ok(item, name);
    assert.ok(/0 以外/.test(item.returns || ""), `${name}: ${item.returns}`);
  }
});
