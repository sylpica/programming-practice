// バッチ70 CFAM-CC 修正レーンの回帰テスト。
// CFAM-CC-R27-01：C++ モードの宣言名予約語集合が C++20 キーワード
// 27語を欠き、識別子として受理して結果を出していた。
// 期待値は実 g++ 13.3.0（-std=c++20）／実 gcc 13.3.0（-std=c17）の
// 実測と C++20 キーワード表（93語）・C17 6.4.1 表（44語）に基づく。
// 完了条件として、C++20 キーワード93語×宣言経路2経路＝186件と
// C17 キーワード44語×2経路＝88件について、宣言名としての受理可否が
// 実コンパイラと全数一致することを確認する（実コンパイラ側の全数
// 照合は修正レーンのプローブで実施し不一致0件を確認済み。本テストは
// アプリ側の全件拒否／受理を機械的に固定する）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { applyAdvancedEngine as applyC } from "../js/types/c/advanced-engine.js";
import { applyAdvancedEngine as applyCpp } from "../js/types/cpp/advanced-engine.js";

const defs = {};
const run = async (lang, code) => {
  if (!defs[lang]) {
    const d = getDefinition(lang);
    const adv = await loadAdvanced(d);
    const merged = mergeCatalog(d, adv);
    if (lang === "c") applyC(d, merged);
    if (lang === "cpp") applyCpp(d, merged);
    d.reference = merged.reference;
    defs[lang] = d;
  }
  const d = defs[lang];
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectErr = async (lang, code) => {
  const r = await run(lang, code);
  assert.ok(errors(r).length > 0, `${code} -> should stop, got ${JSON.stringify(outputs(r))}`);
  assert.deepEqual(outputs(r), [], `${code} -> must not produce output`);
};
const expectOut = async (lang, code, expected) => {
  const r = await run(lang, code);
  assert.deepEqual(errors(r), [], `${code} -> errors`);
  assert.deepEqual(outputs(r), [expected], code);
};

// C++20 キーワード表の全93語（代替トークン11語を含む）。
const CPP20_KEYWORDS = [
  "alignas", "alignof", "asm", "auto", "bool", "break", "case", "catch",
  "char", "char8_t", "char16_t", "char32_t", "class", "concept", "const",
  "consteval", "constexpr", "constinit", "continue", "co_await",
  "co_return", "co_yield", "decltype", "default", "delete", "do",
  "double", "else", "enum", "explicit", "export", "extern", "false",
  "float", "for", "friend", "goto", "if", "inline", "int", "long",
  "mutable", "namespace", "new", "noexcept", "nullptr", "operator",
  "private", "protected", "public", "register", "reinterpret_cast",
  "requires", "return", "short", "signed", "sizeof", "static",
  "static_assert", "static_cast", "struct", "switch", "synchronized",
  "template", "this", "thread_local", "throw", "true", "try", "typedef",
  "typeid", "typename", "union", "unsigned", "using", "virtual", "void",
  "volatile", "wchar_t", "while", "and", "and_eq", "bitand", "bitor",
  "compl", "const_cast", "dynamic_cast", "not", "not_eq", "or", "or_eq",
  "xor", "xor_eq",
];
// 今回追加した27語。
const ADDED27 = [
  "alignas", "alignof", "asm", "char8_t", "char16_t", "char32_t",
  "consteval", "constinit", "co_await", "co_return", "co_yield",
  "decltype", "explicit", "static_assert", "thread_local", "typeid",
  "wchar_t", "and", "and_eq", "bitand", "bitor", "compl", "not_eq",
  "or", "or_eq", "xor", "xor_eq",
];
// C17 6.4.1 キーワード表の全44語。
const C17_KEYWORDS = [
  "auto", "break", "case", "char", "const", "continue", "default",
  "do", "double", "else", "enum", "extern", "float", "for", "goto",
  "if", "inline", "int", "long", "register", "restrict", "return",
  "short", "signed", "sizeof", "static", "struct", "switch",
  "typedef", "union", "unsigned", "void", "volatile", "while",
  "_Alignas", "_Alignof", "_Atomic", "_Bool", "_Complex", "_Generic",
  "_Imaginary", "_Noreturn", "_Static_assert", "_Thread_local",
];

test("R27-01: C++20 キーワード全93語×2経路の宣言名受理可否が実 g++ -std=c++20 と全数一致", async () => {
  assert.equal(CPP20_KEYWORDS.length, 93);
  assert.equal(new Set(CPP20_KEYWORDS).size, 93);
  for (const w of CPP20_KEYWORDS) {
    // synchronized は実 g++ もアプリも識別子として受理する文脈語で、
    // 双方受理が一致する1語（監査実測）。それ以外の92語は双方拒否。
    if (w === "synchronized") {
      await expectOut("cpp", `int main(){ int synchronized = 5; printf("%d", synchronized); return 0; }`, "5");
      await expectOut("cpp", `int synchronized = 5;\nint main(){ printf("%d", synchronized); return 0; }`, "5");
      continue;
    }
    // ローカル宣言経路（c-family.js）。
    await expectErr("cpp", `int main(){ int ${w} = 5; printf("%d", ${w}); return 0; }`);
    // 大域宣言経路（script.js RESERVED_DECL_NAME.cpp）。
    await expectErr("cpp", `int ${w} = 5;\nint main(){ printf("%d", ${w}); return 0; }`);
  }
  // 対照：キーワードでない識別子は従来どおり受理され結果を出す。
  await expectOut("cpp", `int main(){ int myvar = 5; printf("%d", myvar); return 0; }`, "5");
});

test("R27-01: 追加27語は予約語を名指して拒否され、一般形（配列／ポインタ／for初期化）でも受理されない", async () => {
  assert.equal(ADDED27.length, 27);
  for (const w of ADDED27) {
    const r = await run("cpp", `int main(){ int ${w} = 5; printf("%d", ${w}); return 0; }`);
    assert.ok(
      errors(r).some((e) => e.includes(`予約語「${w}」`)),
      `${w} -> ${JSON.stringify(errors(r))}`,
    );
    assert.deepEqual(outputs(r), [], w);
    const rg = await run("cpp", `int ${w} = 5;\nint main(){ printf("%d", ${w}); return 0; }`);
    assert.ok(
      errors(rg).some((e) => e.includes(`予約語「${w}」`)),
      `${w} (global) -> ${JSON.stringify(errors(rg))}`,
    );
    assert.deepEqual(outputs(rg), [], w);
  }
  // 代表5語×一般形（監査プローブの再現）。
  await expectErr("cpp", `int main(){ int co_await[3]; co_await[0] = 5; printf("%d", co_await[0]); return 0; }`);
  await expectErr("cpp", `int main(){ int x = 5; int *alignas = &x; printf("%d", *alignas); return 0; }`);
  await expectErr("cpp", `int main(){ int s = 0; for (int xor = 0; xor < 3; xor++) s += xor; printf("%d", s); return 0; }`);
  await expectErr("cpp", `int main(){ int static_assert = 2; printf("%d", static_assert); return 0; }`);
  await expectErr("cpp", `int main(){ int wchar_t = 3; printf("%d", wchar_t); return 0; }`);
});

test("R27-01: C モード側は是正の影響を受けていない（C17 全44語×2経路が従来どおり拒否）", async () => {
  assert.equal(C17_KEYWORDS.length, 44);
  for (const w of C17_KEYWORDS) {
    await expectErr("c", `int main(void){ int ${w} = 5; printf("%d", ${w}); return 0; }`);
    await expectErr("c", `int ${w} = 5;\nint main(void){ printf("%d", ${w}); return 0; }`);
  }
  await expectOut("c", `int main(void){ int myvar = 5; printf("%d", myvar); return 0; }`, "5");
});

test("R27-01: C++ の文脈識別子と C 専用語の受理は不変", async () => {
  // final／override は文脈識別子として双方受理（従来どおり）。
  await expectOut("cpp", `int main(){ int final = 5; printf("%d", final); return 0; }`, "5");
  await expectOut("cpp", `int main(){ int override = 5; printf("%d", override); return 0; }`, "5");
  // C17 側で追加された語のうち C++ キーワードでないものは受理不変
  // （fix69 の非影響確認を継承。_Complex は次テストの保持件）。
  for (const w of ["restrict", "_Bool", "_Imaginary", "_Generic", "_Noreturn", "_Static_assert", "_Thread_local", "_Alignas", "_Alignof", "_Atomic"]) {
    await expectOut("cpp", `int main(){ int ${w} = 5; printf("%d", ${w}); return 0; }`, "5");
  }
  await expectErr("cpp", `int main(){ int inline = 5; printf("%d", inline); return 0; }`);
});

test("UC-CFAM-CC-R27-01 は保持：C++ モードの _Complex 受理を現行のまま固定する", async () => {
  // 裁定（保持）：_Complex は C++20 キーワード表93語に含まれないため
  // 規格を正とすればアプリの受理が正しい。一方、実 g++ 13.3.0
  // -std=c++20 は GNU 拡張のキーワード扱いで拒否する（修正レーンで
  // 実測）。規格表と実実装が衝突し、どちらを正とするかで結論が
  // 変わるため欠陥化せず、現行の受理を保持件として固定する。
  await expectOut("cpp", `int main(){ int _Complex = 5; printf("%d", _Complex); return 0; }`, "5");
  // C モードでは _Complex は C17 キーワードとして従来どおり拒否。
  await expectErr("c", `int main(void){ int _Complex = 5; printf("%d", _Complex); return 0; }`);
});
