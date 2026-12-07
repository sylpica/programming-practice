// 修正バッチ73・CFAM-CC レーン回帰テスト
// 対象（いずれも監査 conv-r30 CFAM-CC、実 gcc／g++ 13.3.0
// -std=c17／-std=c++20、-fsyntax-only で全セル実測）:
// - CFAM-CC-R30-01（P3）: C++ の名前付き参照宣言子形 `int and x`
//   等が、参照宣言子の吸収が `*` 直後の場合に限られていたため
//   「予約語「and」は引数名として使えません」の虚偽原因で拒否
//   されていた。吸収を一般形（宣言子名の直前にある and／bitand
//   で、名前の後ろに配列サフィックスが無い形）へ広げ、実 g++ の
//   受理／拒否と一致することを固定する。
// - CFAM-CC-R30-02（P3）: 先行指定子検査が先頭語にしか届かず、
//   置けない指定子が2語目以降にある形（const static int 等）を
//   実コンパイラ拒否に反して受理していた。照合を宣言子名より
//   前の指定子列全体へ広げ、実コンパイラと一致することを固定
//   する。名前より後ろの語（int a[static 5] の配列内 static、
//   実 gcc 受理）は対象外であることもあわせて固定する。
// あわせてバッチ72是正（R29-01／02）と統合調整（改行形 main）が
// 一般形でも固定していることを回帰として確認する。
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

/* ================= CFAM-CC-R30-01 ================= */

// 実 g++ が受理する名前付き参照形（監査 §1-1 の7セル）。
const CPP_R30_01_ACCEPT = [
  "int and x", "int bitand x", "char and x", "long and x",
  "double bitand x", "const int and x", "unsigned and x",
];

test("CFAM-CC-R30-01: C++ の名前付き参照形7セルを実 g++ どおり受理する", async () => {
  assert.equal(CPP_R30_01_ACCEPT.length, 7);
  for (const p of CPP_R30_01_ACCEPT)
    assert.equal(await ccAccepted("cpp", p), true, `cpp ${p}`);
});

test("CFAM-CC-R30-01一般形: 参照宣言子の位置格子が実 g++ と一致する", async () => {
  // 受理形：ポインタ修飾子を挟む形・型修飾子の後ろ・複合型・タグ型。
  for (const p of [
    "int *and x", "int *bitand x", "int *const and x", "int const and x",
    "unsigned long and x", "long long and x", "const int bitand x",
    "volatile int and x", "short and x", "float bitand x", "bool and x",
    "struct S and x", "int and x, char *y", "int and x, int z",
  ])
    assert.equal(await ccAccepted("cpp", p), true, `cpp ${p}`);
  // 拒否形：参照語が宣言子名の直前にない形・参照の配列・参照で
  // ない代替トークン・型の無い形。
  for (const p of [
    "int and and x", "int bitand and x", "int and *x", "int bitand *x",
    "int and const x", "int bitand const x", "int and volatile x",
    "int and x[]", "int and x[3]", "int bitand x[]", "char and[]",
    "int or x", "int and_eq x", "int bitor x", "int compl x", "and x",
  ])
    assert.equal(await ccReservedRejected("cpp", p), true, `cpp ${p}`);
  // 無名形（従来どおり受理）。
  for (const p of ["int and", "int bitand", "int *and"])
    assert.equal(await ccAccepted("cpp", p), true, `cpp ${p}`);
});

/* ================= CFAM-CC-R30-02 ================= */

// 実コンパイラが拒否する「置けない指定子が2語目以降」12セル
// （監査 §1-2、C 6／C++ 6）。
const C_R30_02_REJECT = [
  "const static int", "const static int x", "const extern int x",
  "const typedef int", "volatile static int x", "unsigned static int",
];
const CPP_R30_02_REJECT = [
  "const static int", "const mutable int", "const mutable int x",
  "const constexpr int", "const thread_local int x", "const virtual int x",
];

test("CFAM-CC-R30-02: C の2語目以降の置けない指定子6セルを実 gcc どおり拒否する", async () => {
  assert.equal(C_R30_02_REJECT.length, 6);
  for (const p of C_R30_02_REJECT)
    assert.equal(await ccReservedRejected("c", p), true, `c ${p}`);
});

test("CFAM-CC-R30-02: C++ の2語目以降の置けない指定子6セルを実 g++ どおり拒否する", async () => {
  assert.equal(CPP_R30_02_REJECT.length, 6);
  for (const p of CPP_R30_02_REJECT)
    assert.equal(await ccReservedRejected("cpp", p), true, `cpp ${p}`);
});

test("CFAM-CC-R30-02一般形: 指定子列のどの位置でも、名前より後ろは対象外", async () => {
  // 3語目以降・型語の後ろ・ポインタ修飾子の後ろでも拒否（実測）。
  for (const p of [
    "const auto int", "const restrict int", "const extern int",
    "const unsigned static int x", "register static int",
    "const volatile static int x", "inline static int",
    "_Atomic static int", "long static int x", "int static x",
    "const int static x", "int *const static x",
  ])
    assert.equal(await ccReservedRejected("c", p), true, `c ${p}`);
  for (const p of [
    "const extern int", "const typedef int", "const auto int",
    "const consteval int", "const constinit int x", "const explicit int",
    "const friend int", "const typename int", "volatile constexpr int x",
    "const unsigned mutable int", "int static x", "int mutable x",
    "long static int", "const int static x", "int *const static x",
  ])
    assert.equal(await ccReservedRejected("cpp", p), true, `cpp ${p}`);
  // 正当形は受理のまま：先行指定子の正当な並び、配列サフィックス
  // 内の static（名前より後ろ）、通常の引数リスト、識別子の一部。
  for (const p of [
    "const int", "register int", "const register int", "int a[static 5]",
    "int argc, char **argv", "int static_cast", "const char *x",
  ])
    assert.equal(await ccAccepted("c", p), true, `c ${p}`);
  for (const p of ["const int", "register int", "const register int", "int argc, char **argv"])
    assert.equal(await ccAccepted("cpp", p), true, `cpp ${p}`);
  // 先頭位置形（バッチ72で固定済み）も拒否のまま。
  assert.equal(await ccReservedRejected("c", "static int"), true);
  assert.equal(await ccReservedRejected("c", "extern int"), true);
  assert.equal(await ccReservedRejected("cpp", "mutable int"), true);
});

/* ================= バッチ72是正の一般形回帰 ================= */

test("バッチ72回帰: R29-01 の24セルは一般形でも予約語拒否のまま", async () => {
  for (const p of [
    "int argc, char **register", "int argc, char **inline",
    "int argc, char **_Noreturn", "int argc, char **signed",
    "int argc, char **unsigned", "int *register", "int *inline",
    "int *_Noreturn", "int *long", "int *short",
    "restrict int", "struct int x",
  ])
    assert.equal(await ccReservedRejected("c", p), true, `c ${p}`);
  for (const p of [
    "int argc, char **register", "int argc, char **signed",
    "int argc, char **unsigned", "int *register", "int *long",
    "int *short", "char and[]", "char bitand[]",
    "mutable int", "constexpr int", "enum int x", "class int x",
  ])
    assert.equal(await ccReservedRejected("cpp", p), true, `cpp ${p}`);
});

test("バッチ72回帰: R29-02 の4セルと一般形対照は受理のまま", async () => {
  for (const p of ["int _Complex", "int argc, char **restrict", "int *restrict", "char _Complex[]"])
    assert.equal(await ccAccepted("c", p), true, `c ${p}`);
  for (const p of ["char **restrict argv", "char _Complex", "short _Complex", "char _Complex x"])
    assert.equal(await ccAccepted("c", p), true, `c ${p}`);
});

test("バッチ72統合調整回帰: 改行形 main の変種も同一行形どおり実行される", async () => {
  const variants = [
    "#include <stdio.h>\nint\nmain(int myvar) { printf(\"%d\", 5); return 0; }",
    "#include <stdio.h>\nint\n\nmain(int myvar) { printf(\"%d\", 5); return 0; }",
    "#include <stdio.h>\nint main\n(int myvar) { printf(\"%d\", 5); return 0; }",
    "#include <stdio.h>\nvoid\nmain() { printf(\"%d\", 5); }",
    "#include <stdio.h>\r\nint\r\nmain(int myvar) { printf(\"%d\", 5); return 0; }",
  ];
  for (const code of variants) {
    const r = await runCC("c", code);
    assert.deepEqual(ccErrs(r), [], code);
    assert.deepEqual(ccOut(r), ["5"], code);
  }
  // キーワード拒否は改行を跨いでも到達する（引数リスト内改行）。
  const r = await runCC("c", "#include <stdio.h>\nint main(int argc,\n char **register) { printf(\"%d\", 5); return 0; }");
  assert.equal(ccOut(r).length, 0);
  assert.equal(ccErrs(r).some((e) => String(e.message || e).includes("予約語")), true);
});
