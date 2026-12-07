// バッチ69 CFAM-CC 修正レーンの回帰テスト。
// CFAM-CC-R26-01：C モードの宣言名予約語集合が C17 キーワード12語
// （inline／restrict／_Bool／_Complex／_Imaginary／_Generic／
// _Noreturn／_Static_assert／_Thread_local／_Alignas／_Alignof／
// _Atomic）を欠き、識別子として受理して結果まで出していた。
// 期待値は実 gcc／g++ 13.3.0（-std=c17／-std=c++20）の実測と
// ISO C17 6.4.1 のキーワード表（44語）に基づく。
// 完了条件として、C17 キーワード44語全数について宣言名としての
// 受理可否が実 gcc -std=c17 と一致することを機械的に確認する。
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
// 今回追加した12語。
const ADDED12 = [
  "inline", "restrict", "_Bool", "_Complex", "_Imaginary", "_Generic",
  "_Noreturn", "_Static_assert", "_Thread_local", "_Alignas",
  "_Alignof", "_Atomic",
];

test("R26-01: C17 キーワード全44語が C モードの宣言名として拒否される（実 gcc -std=c17 と全数一致）", async () => {
  assert.equal(C17_KEYWORDS.length, 44);
  for (const w of C17_KEYWORDS) {
    // 実 gcc 13.3.0 -std=c17 は44語全てを `int <語> = 5;` で拒否（実測）。
    await expectErr("c", `int main(void){ int ${w} = 5; printf("%d", ${w}); return 0; }`);
  }
  // 対照：キーワードでない識別子は従来どおり受理され結果を出す。
  await expectOut("c", `int main(void){ int myvar = 5; printf("%d", myvar); return 0; }`, "5");
});

test("R26-01: 追加12語は大域宣言でも予約語として拒否される", async () => {
  for (const w of ADDED12) {
    const r = await run("c", `int ${w} = 5;\nint main(void){ printf("%d", ${w}); return 0; }`);
    assert.ok(
      errors(r).some((e) => e.includes(`予約語「${w}」`)),
      `${w} -> ${JSON.stringify(errors(r))}`,
    );
    assert.deepEqual(outputs(r), [], w);
  }
});

test("R26-01: inline は8位置全形で拒否される（監査プローブの再現）", async () => {
  const forms = [
    `int main(void){ int inline = 5; printf("%d", inline); return 0; }`, // 宣言
    `int main(void){ int inline; inline = 5; printf("%d", inline); return 0; }`, // 代入使用
    `int main(void){ int inline = 2; printf("%d", inline + 3); return 0; }`, // 引数内演算
    `int main(void){ int inline = 5; if (inline) printf("%d", inline); return 0; }`, // if 条件
    `int main(void){ int s = 0; for (int inline = 0; inline < 3; inline++) s += inline; printf("%d", s); return 0; }`, // for 初期化
    `int main(void){ int inline[3]; inline[0] = 5; printf("%d", inline[0]); return 0; }`, // 配列宣言
    `int main(void){ int x = 5; int *inline = &x; printf("%d", *inline); return 0; }`, // ポインタ宣言
    `int main(void){ int inline[3] = {0,0,0}; inline[1] = 5; printf("%d", inline[1]); return 0; }`, // 配列要素代入
  ];
  for (const code of forms) await expectErr("c", code);
});

test("R26-01: ユーザ定義関数・構造体・typedef は名前によらず未対応停止のまま（モデル境界）", async () => {
  // これらの表面は通常名でも未対応停止であり、キーワード名でも
  // 「受理して結果を出す」ことはない（宣言名照合以前の境界）。
  await expectErr("c", `int f(int inline){ return inline; }\nint main(void){ printf("%d", f(5)); return 0; }`);
  await expectErr("c", `int f(int x){ return x; }\nint main(void){ printf("%d", f(5)); return 0; }`);
  await expectErr("c", `struct S { int inline; };\nint main(void){ struct S s; s.inline = 5; printf("%d", s.inline); return 0; }`);
  await expectErr("c", `typedef int inline;\nint main(void){ inline x = 5; printf("%d", x); return 0; }`);
});

test("R26-01: C++ モードに影響しない（キーワードでない12語中10語は識別子として受理、inline は拒否）", async () => {
  // 実 g++ 13.3.0 -std=c++20 実測：inline はキーワードで拒否、
  // それ以外（_Complex を除く。_Complex は g++ の GNU 拡張で
  // キーワード扱いのため本テストの対象外とし従来どおり）は受理。
  for (const w of ["restrict", "_Bool", "_Imaginary", "_Generic", "_Noreturn", "_Static_assert", "_Thread_local", "_Alignas", "_Alignof", "_Atomic"]) {
    await expectOut("cpp", `int main(){ int ${w} = 5; printf("%d", ${w}); return 0; }`, "5");
  }
  await expectErr("cpp", `int main(){ int inline = 5; printf("%d", inline); return 0; }`);
  // C++ キーワードの従来拒否も不変（監査の95語全数照合への回帰なし）。
  for (const w of ["class", "template", "namespace", "new", "this", "virtual", "constexpr", "nullptr", "operator", "using"]) {
    await expectErr("cpp", `int main(){ int ${w} = 5; printf("%d", ${w}); return 0; }`);
  }
  // C++ の文脈識別子 final／override は従来どおり受理（R13-01／R14-01）。
  await expectOut("cpp", `int main(){ int final = 5; printf("%d", final); return 0; }`, "5");
  await expectOut("cpp", `int main(){ int override = 5; printf("%d", override); return 0; }`, "5");
});

test("保持件は不変：C の bool／true／false 拒否、printf %u 停止、指定初期化子の停止", async () => {
  // 保持件（再裁定しない）：C の `int bool = 5;` は引き続き予約語拒否。
  const r1 = await run("c", `int main(void){ int bool = 5; printf("%d", bool); return 0; }`);
  assert.ok(errors(r1).some((e) => e.includes("予約語「bool」")), JSON.stringify(errors(r1)));
  // UC-CFAM-CC-R24-01（ピン済み）：printf("%u", 42) は一様停止。
  const r2 = await run("c", `int main(void){ printf("%u", 42); return 0; }`);
  assert.ok(errors(r2).some((e) => e.includes("printfの書式と引数型が一致しません")), JSON.stringify(errors(r2)));
  // UC-CFAM-CC-R24-03（ピン済み）：指定初期化子は受理されず停止する。
  await expectErr("c", `int main(void){ int a[3] = {[1] = 5}; printf("%d", a[1]); return 0; }`);
});
