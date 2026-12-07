// 修正バッチ74・CFAM-CC レーン回帰テスト
// 対象（監査 conv-r31 CFAM-CC、実 gcc／g++ 13.3.0
// -std=c17／-std=c++20、-fsyntax-only で全セル実測）:
// - CFAM-CC-R31-01（P3）: 括弧付き・関数形宣言子の引数形6セルが、
//   実在しない引数名を原因とする虚偽の予約語拒否で停止していた。
//   機構は checkMainParamNames が区間分割では括弧深度でカンマを
//   保護しながら、名前候補の選択と言語走査では括弧深度を無視して
//   平坦化していたこと。是正は、外側宣言子の照合を括弧深度0の
//   トークンだけに限ること（括弧内＝入れ子の関数宣言子の引数列・
//   括弧付き宣言子の中身は外側の候補・構造・語順の判定から外す）。
//   括弧を含む形は後段のパーサが解釈エラー／未対応で正直に停止
//   する（候補 UC-CFAM-CC-R31-02 の8セルと同じ扱い）ため、本
//   テストでは「出力なしで停止し、かつ予約語を原因としない」
//   ことを固定する。黙った受理にならないこともあわせて固定する。
// あわせて、候補として保持された2件（UC-CFAM-CC-R31-01 の引数
// 位置の型完全性・実在性の未検査、UC-CFAM-CC-R31-02 の正直な
// 停止サブセット8セル）と保持項目（C `int bool = 5;` の宣言名
// 位置の予約語拒否、引数名位置の `int bool` 受理）が不変である
// こと、バッチ73是正（参照宣言子・指定子列全体の検査）の一般形
// が括弧深度の是正で壊れていないことを回帰として確認する。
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
// 正直な停止：出力なしで停止し、予約語を原因とするエラーは無い。
const ccHonestStopped = async (lang, params) => {
  const r = await runCC(lang, mainProg(params));
  return (
    ccOut(r).length === 0 &&
    ccErrs(r).length > 0 &&
    !ccErrs(r).some((e) => String(e.message || e).includes("予約語"))
  );
};

/* ================= CFAM-CC-R31-01（欠陥6セル） ================= */

// 実 gcc／g++ が受理する形（監査 §1 の6セル）。従来はいずれも
// 「予約語「int／register／and」は引数名として使えません」の
// 虚偽原因で停止していた。
const R31_01_CELLS = [
  ["c", "int f(int)"],
  ["cpp", "int f(int)"],
  ["c", "int f(int register)"],
  ["cpp", "int f(int register)"],
  ["cpp", "int and f(int)"],
  ["cpp", "int and (x)"],
];

test("CFAM-CC-R31-01: 欠陥6セルが虚偽の予約語拒否でなく正直な停止になる", async () => {
  assert.equal(R31_01_CELLS.length, 6);
  for (const [lang, p] of R31_01_CELLS) {
    assert.equal(await ccReservedRejected(lang, p), false, `${lang} ${p} は予約語拒否でないこと`);
    assert.equal(await ccHonestStopped(lang, p), true, `${lang} ${p} は正直な停止であること`);
  }
});

/* ================= 一般形：関数形宣言子 ================= */

test("CFAM-CC-R31-01一般形: 関数形宣言子の入れ子引数形は予約語を名指ししない", async () => {
  // 入れ子の引数列にある型語・指定子・修飾子・名前・配列・ポインタ・
  // 関数ポインタは、いずれも外側引数の名前ではない（全形とも実
  // gcc／g++ 受理を実測。アプリは括弧形として正直に停止する）。
  const innerForms = [
    "int f(char)", "int f(void)", "int f(int, char)", "int f(const int)",
    "int f(int *)", "int f(char *)", "int f(unsigned long)",
    "int f(int x, char y)", "int g(int)", "int f(int (*cb)(int))",
    "int f(int[3])", "int f(int [])", "long f(double)", "int f(int const)",
    "int f(register int)", "int f(volatile int)", "int f(int volatile)",
    "int f(int register)", "int f(int x)",
  ];
  for (const lang of ["c", "cpp"])
    for (const p of innerForms)
      assert.equal(await ccHonestStopped(lang, p), true, `${lang} ${p}`);
  // 参照を返す関数形・第2区間にある関数形・括弧付き参照形（C++）。
  for (const p of [
    "int and f(char)", "int bitand f(int)", "const int and f(int)",
    "int bitand (x)", "int y, int f(int)", "int f(int), int y",
    "int y, int and (x)", "int and (x), int y",
  ])
    assert.equal(await ccHonestStopped("cpp", p), true, `cpp ${p}`);
  assert.equal(await ccHonestStopped("c", "int y, int f(int)"), true);
  assert.equal(await ccHonestStopped("c", "int f(int), int y"), true);
});

/* ================= 一般形：括弧付き宣言子 ================= */

test("CFAM-CC-R31-01一般形: 括弧付き宣言子の形は予約語を名指ししない", async () => {
  const parenForms = [
    "int (x)", "int ((x))", "int (*(fp))", "int (*fp)", "int (x)[3]",
    "char (c)", "int (*fp)(char)", "int (*fp)(int register)",
    "int ( *fp )(int)", "int (*fp)(int)", "int (*fp)(int, char)",
  ];
  for (const lang of ["c", "cpp"])
    for (const p of parenForms)
      assert.equal(await ccHonestStopped(lang, p), true, `${lang} ${p}`);
});

/* ================= 候補の保持（変更しない） ================= */

test("保持 UC-CFAM-CC-R31-02: 正直な停止サブセット8セルは不変", async () => {
  // 監査 §2 の候補側8セル。従来から解釈エラー／未対応の正直な
  // 停止であり、欠陥ではない残部として保持する。
  const cells = [
    ["c", "int (x)"], ["cpp", "int (x)"], ["c", "int ((x))"],
    ["c", "int (*fp)(int)"], ["cpp", "int (*fp)(int)"],
    ["c", "int f(int x)"], ["c", "int (*fp)(int, char)"],
    ["c", "int (x)[3]"],
  ];
  assert.equal(cells.length, 8);
  for (const [lang, p] of cells)
    assert.equal(await ccHonestStopped(lang, p), true, `${lang} ${p}`);
});

test("保持 UC-CFAM-CC-R31-01: 引数位置の型完全性・実在性は一様に未検査のまま", async () => {
  // 宣言済み設計境界として保持（監査 §2（a））。enum への参照だけを
  // 切り出して欠陥化しない。
  assert.equal(await ccAccepted("cpp", "enum E and x"), true);
  assert.equal(await ccAccepted("cpp", "enum E x"), true);
});

test("保持: C の `int bool = 5;` は宣言名位置の予約語拒否、引数名位置は受理のまま", async () => {
  const r = await runCC("c", `#include <stdio.h>\nint main(void) { int bool = 5; printf("%d", 5); return 0; }`);
  assert.equal(ccOut(r).length, 0);
  assert.equal(ccErrs(r).some((e) => String(e.message || e).includes("予約語")), true);
  assert.equal(await ccAccepted("c", "int bool"), true);
  assert.equal(await ccAccepted("c", "int true"), true);
  assert.equal(await ccReservedRejected("cpp", "int bool"), true);
});

/* ================= バッチ73是正の回帰（括弧深度是正で壊さない） ================= */

test("バッチ73回帰: 参照宣言子の一般形（括弧なし）は不変", async () => {
  for (const p of [
    "int and x", "int bitand x", "char and x", "long and x",
    "double bitand x", "const int and x", "unsigned and x",
    "int *and x", "unsigned long long and x", "int **and x",
    "struct S and x", "int and x, int and y",
  ])
    assert.equal(await ccAccepted("cpp", p), true, `cpp ${p}`);
  for (const p of [
    "int and and x", "int and *x", "int and const x", "int and x[]",
    "int and x[3]", "char and[]", "int or x", "and x",
  ])
    assert.equal(await ccReservedRejected("cpp", p), true, `cpp ${p}`);
  for (const p of ["int and", "int bitand", "int *and"])
    assert.equal(await ccAccepted("cpp", p), true, `cpp ${p}`);
});

test("バッチ73回帰: 指定子列全体の検査と外側の予約語拒否は不変", async () => {
  for (const p of [
    "const static int x", "const extern int x", "int static x",
    "int *static x", "char **register", "int *register",
    "int argc, char **register",
  ])
    assert.equal(await ccReservedRejected("c", p), true, `c ${p}`);
  for (const p of [
    "const static int x", "const mutable int x", "const virtual int x",
    "int static x", "char **register", "int argc, char **register",
  ])
    assert.equal(await ccReservedRejected("cpp", p), true, `cpp ${p}`);
  // 正当形ガードは受理のまま。
  for (const p of [
    "int x", "int", "int register", "const int", "int a[static 5]",
    "int argc, char **argv", "int *x", "unsigned long x",
    "int register x", "const register int",
  ])
    assert.equal(await ccAccepted("c", p), true, `c ${p}`);
  for (const p of [
    "int x", "int", "int register", "const int",
    "int argc, char **argv", "int *x", "unsigned long x",
  ])
    assert.equal(await ccAccepted("cpp", p), true, `cpp ${p}`);
});
