// 修正バッチ72・CFAM-CC レーン回帰テスト
// 対象:
// - CFAM-CC-R29-01（P3）: バッチ71の main 引数名照合の吸収モデルが
//   語順のみで宣言子の構造を見ず、実コンパイラが拒否するキーワード
//   名・タグ名位置を受理していた残存24セル（C 12／C++ 12）。
//   宣言子の構造（`*` 直後＝ポインタ宣言子位置、struct／enum／
//   union／class 直後＝タグ名位置、先行指定子の可否、参照宣言子
//   and／bitand と配列サフィックスの非結合）を見るよう拡張し、
//   実 gcc／g++ 13.3.0（-std=c17／-std=c++20、-fsyntax-only）の
//   受理／拒否と一致することを固定する。
// - CFAM-CC-R29-02（P3）: 正当な無名引数形の虚偽拒否4セル
//   （C の char **restrict／int *restrict＝ポインタ修飾子 restrict、
//   char _Complex[]／int _Complex＝型指定子 _Complex の結合形）。
// 候補裁定:
// - UC-CFAM-CC-R29-01: 保持。C の単独修飾子形（int main(const) 等
//   6形）は gcc 既定では受理されるが -pedantic-errors では全件拒否
//   （型指定子を欠く C17 制約違反で、受理は GNU の暗黙 int 寛容に
//   依存）。規格オラクルを優先し、現行の予約語拒否をピンする。
// - UC-CFAM-CC-R29-02: 保持。戻り型と main の間の改行形は通常名
//   でも「変数名が必要です」で正直停止する既存のパーサ横断の癖で、
//   キーワード照合とは無関係。誤値を出さないため現行挙動をピン。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { applyAdvancedEngine as applyC } from "../js/types/c/advanced-engine.js";
import { applyAdvancedEngine as applyCpp } from "../js/types/cpp/advanced-engine.js";

const ccDefs = {};
const runCC = async (lang, code) => {
  if (!ccDefs[lang]) {
    const d = getDefinition(lang);
    const adv = await loadAdvanced(d);
    const merged = mergeCatalog(d, adv);
    if (lang === "c") applyC(d, merged); else applyCpp(d, merged);
    d.reference = merged.reference;
    ccDefs[lang] = d;
  }
  return ccDefs[lang].simulate(code, structuredClone(ccDefs[lang].model.defaults));
};
const ccErrs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const ccOut = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const mainProg = (params) => `#include <stdio.h>\nint main(${params}) { printf("%d", 5); return 0; }`;
const ccAccepted = async (lang, params) => {
  const r = await runCC(lang, mainProg(params));
  return ccErrs(r).length === 0 && ccOut(r).join("") === "5";
};
const ccReservedRejected = async (lang, params) => {
  const r = await runCC(lang, mainProg(params));
  return ccOut(r).length === 0 && ccErrs(r).some((e) => String(e.message || e).includes("予約語"));
};

/* ================= CFAM-CC-R29-01 ================= */

// 実 gcc が拒否する C 12セル（監査 CFAM-CC §1）。
const C_R29_01_REJECT = [
  "int argc, char **register", "int argc, char **inline",
  "int argc, char **_Noreturn", "int argc, char **signed",
  "int argc, char **unsigned", "int *register", "int *inline",
  "int *_Noreturn", "int *long", "int *short",
  "restrict int", "struct int x",
];
// 実 g++ が拒否する C++ 12セル（監査 CFAM-CC §1）。
const CPP_R29_01_REJECT = [
  "int argc, char **register", "int argc, char **signed",
  "int argc, char **unsigned", "int *register", "int *long",
  "int *short", "char and[]", "char bitand[]",
  "mutable int", "constexpr int", "enum int x", "class int x",
];

test("CFAM-CC-R29-01: C の残存12セルを実 gcc どおり拒否する", async () => {
  assert.equal(C_R29_01_REJECT.length, 12);
  for (const p of C_R29_01_REJECT)
    assert.equal(await ccReservedRejected("c", p), true, `c ${p}`);
});

test("CFAM-CC-R29-01: C++ の残存12セルを実 g++ どおり拒否する", async () => {
  assert.equal(CPP_R29_01_REJECT.length, 12);
  for (const p of CPP_R29_01_REJECT)
    assert.equal(await ccReservedRejected("cpp", p), true, `cpp ${p}`);
});

test("CFAM-CC-R29-01一般形: ポインタ位置・タグ位置・先行指定子の同型形も拒否する", async () => {
  // ポインタ宣言子の直後に名前が続く形（実コンパイラ拒否を実測）。
  assert.equal(await ccReservedRejected("c", "int *register x"), true);
  assert.equal(await ccReservedRejected("c", "int *unsigned x"), true);
  assert.equal(await ccReservedRejected("c", "int **signed"), true);
  assert.equal(await ccReservedRejected("cpp", "int *signed x"), true);
  assert.equal(await ccReservedRejected("cpp", "int *mutable"), true);
  // タグ名位置の一般形。
  assert.equal(await ccReservedRejected("c", "union int x"), true);
  assert.equal(await ccReservedRejected("cpp", "struct int x"), true);
  // 先行指定子の一般形（名前付きでも実コンパイラは拒否）。
  assert.equal(await ccReservedRejected("c", "static int"), true);
  assert.equal(await ccReservedRejected("c", "static int x"), true);
  assert.equal(await ccReservedRejected("c", "restrict int x"), true);
  assert.equal(await ccReservedRejected("c", "const restrict int"), true);
  assert.equal(await ccReservedRejected("cpp", "mutable int x"), true);
  assert.equal(await ccReservedRejected("cpp", "constexpr int x"), true);
  // 参照宣言子と配列サフィックスの非結合（実 g++ 拒否）。
  assert.equal(await ccReservedRejected("cpp", "int and[]"), true);
  assert.equal(await ccReservedRejected("cpp", "char *and[]"), true);
});

/* ================= CFAM-CC-R29-02 ================= */

test("CFAM-CC-R29-02: C の正当な無名引数形4セルを実 gcc どおり受理する", async () => {
  for (const p of ["int _Complex", "int argc, char **restrict", "int *restrict", "char _Complex[]"])
    assert.equal(await ccAccepted("c", p), true, `c ${p}`);
});

test("CFAM-CC-R29-02対照: restrict／_Complex の正当な一般形は受理し、不正な位置は拒否する", async () => {
  // ポインタ修飾子としての restrict（名前付き・二重ポインタ含む）。
  assert.equal(await ccAccepted("c", "char **restrict argv"), true);
  assert.equal(await ccAccepted("c", "int *restrict p"), true);
  assert.equal(await ccAccepted("c", "int **restrict"), true);
  // _Complex の結合形（実 gcc 受理を実測）。
  assert.equal(await ccAccepted("c", "char _Complex"), true);
  assert.equal(await ccAccepted("c", "short _Complex"), true);
  assert.equal(await ccAccepted("c", "char _Complex x"), true);
  // restrict の不正位置（実 gcc 拒否を実測）。
  assert.equal(await ccReservedRejected("c", "int restrict"), true);
});

/* ================= 主経路の回帰（バッチ71） ================= */

test("CFAM-CC-R29是正後も正当な宣言子形を受理する（対照）", async () => {
  for (const p of [
    "int argc, char **argv", "int argc, char **const", "int *const",
    "int *volatile", "char **const", "int *_Atomic", "const int",
    "register int", "_Noreturn int", "long long", "void", "int",
    "char *const *argv", "unsigned long", "int const",
  ])
    assert.equal(await ccAccepted("c", p), true, `c ${p}`);
  for (const p of [
    "int argc, char **argv", "int argc, char **const", "const int",
    "long long", "void", "int", "int and", "int bitand", "char and",
    "int *const", "int *and", "int *and x", "register int",
  ])
    assert.equal(await ccAccepted("cpp", p), true, `cpp ${p}`);
});

// バッチ71の主経路（int <kw> 基本形）の全数表は fix71-small.test.js
// と同一（C++ 93語／C 44語、受理集合は実コンパイラ実測）。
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
  "volatile", "wchar_t", "while",
  "and", "and_eq", "bitand", "bitor", "compl", "const_cast", "dynamic_cast",
  "not", "not_eq", "or", "or_eq", "xor", "xor_eq",
];
const CPP_MAIN_ACCEPT = new Set([
  "const", "long", "register", "short", "signed", "unsigned", "volatile",
  "and", "bitand", "synchronized",
]);
const C17_KEYWORDS = [
  "auto", "break", "case", "char", "const", "continue", "default", "do",
  "double", "else", "enum", "extern", "float", "for", "goto", "if", "int",
  "long", "register", "return", "short", "signed", "sizeof", "static",
  "struct", "switch", "typedef", "union", "unsigned", "void", "volatile",
  "while", "inline", "restrict", "_Alignas", "_Alignof", "_Atomic",
  "_Bool", "_Complex", "_Generic", "_Imaginary", "_Noreturn",
  "_Static_assert", "_Thread_local",
];
const C_MAIN_ACCEPT = new Set([
  "const", "inline", "long", "register", "short", "signed", "unsigned",
  "volatile", "_Atomic", "_Complex", "_Noreturn",
]);

test("CFAM-CC-R29回帰: C++ main 引数名の主経路が実 g++ と全数一致（93語）", async () => {
  assert.equal(CPP20_KEYWORDS.length, 93);
  for (const kw of CPP20_KEYWORDS)
    assert.equal(await ccAccepted("cpp", `int ${kw}`), CPP_MAIN_ACCEPT.has(kw), `cpp int ${kw}`);
});

test("CFAM-CC-R29回帰: C main 引数名の主経路が実 gcc と全数一致（44語）", async () => {
  assert.equal(C17_KEYWORDS.length, 44);
  for (const kw of C17_KEYWORDS)
    assert.equal(await ccAccepted("c", `int ${kw}`), C_MAIN_ACCEPT.has(kw), `c int ${kw}`);
});

/* ================= 候補の保持ピン ================= */

test("UC-CFAM-CC-R29-01保持ピン: C の単独修飾子形は規格オラクル優先で拒否のまま", async () => {
  // gcc 既定は GNU 暗黙 int で受理するが、-pedantic-errors（C17
  // 制約）では6形とも拒否されることを実測済み。保持裁定として固定。
  for (const p of ["const", "volatile", "register", "inline", "_Noreturn", "_Atomic"])
    assert.equal(await ccReservedRejected("c", p), true, `c ${p}`);
});

test("UC-CFAM-CC-R29-02（バッチ72統合調整で解消）: 戻り型と main の間の改行形も同一行形どおり実行される", async () => {
  // 当初は「変数名が必要です」の正直停止として保持ピンだったが、
  // G07-R29-03（関数定義検出の改行読み飛ばし）で停止文言が「ユーザ
  // 定義関数 main の定義は未対応です」に化けたため、統括の統合調整
  // で入口検出自体を改行耐性にし、実 gcc／g++ どおり実行される形に
  // 解消した（保持裁定は本調整で supersede）。
  const r = await runCC("c", "#include <stdio.h>\nint\nmain(int myvar) { printf(\"%d\", 5); return 0; }");
  assert.deepEqual(ccErrs(r), []);
  assert.deepEqual(ccOut(r), ["5"]);
  // 同一行形は正常実行する（対照）。
  const r2 = await runCC("c", mainProg("int myvar"));
  assert.deepEqual(ccOut(r2), ["5"]);
});
