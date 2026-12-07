// 収束判定ラウンド第8試行 横断レーン XSEM（型横断の意味論）回帰テスト。
// 土台 4861cd1（バッチ50統合済み）で、バッチ47〜50裁定群と第7試行の
// 自レーン是正2件を「前回と違う経路」で再検証した結果を固定する。
// 本ラウンドの新規の実質的欠陥はゼロ。以下は全て保持・記録の固定である。
//
// 前回と違う経路の対応：
//  - ImageJ &&／|| 非短絡: 第7試行は右辺の副作用（変数変化）で観測。
//    本試行は右辺の「未定義関数エラーが表面化するか」で観測（別観測量）。
//  - R 連鎖比較: 第7試行までの保持はアプリ側の停止確認のみ。本試行は
//    実 R 4.3.3 にファイル経由で `3 > 2 > 1` を食わせ、パースエラー
//    "unexpected '>'" であることを一次実測し、アプリの名前指し停止が
//    実物の拒否と一致することを確認した。
//  - ImageJ ^: 本試行で公式 Macro Language 演算子表（wsr.imagej.net、
//    Wayne Rasband 公式）を新規に取得し、^ = 優先順位2の bitwise XOR
//    であることを一次情報で確定（累乗は pow()。^ が累乗なのは
//    Process>Math>Equation 等の別言語でありマクロ言語ではない）。
//  - VBA 文字列の条件位置: 第7試行は If "0" の分岐のみ。本試行は
//    CBool 家族（"0"／"1"／"abc"）と If "abc" のエラー13まで拡張し、
//    VB & VBA in a Nutshell／Access VBA 書籍の CBool 規則と照合した。
//  - AHK ??: 第7試行は代入右辺位置のみ。本試行は関数引数位置
//    （Abs／StrLen）と遅延性（右辺 1/0 の表面化有無）まで拡張。
//  - R repeat: バッチ50是正（式位置の NULL 化）を、print 位置・代入位置・
//    副作用累積・c(...) 内位置の4位置で実 R と照合。
//
// AHK ?? の左辺制限は一次情報で裁定済み：
//  - 公式ドキュメント v2「Variables and Expressions」演算子表の ?? 行は
//    "If the left operand (which must be a variable) has a value, it
//    becomes the result and the right branch is skipped" と明記する。
//    プロパティ／添字左辺のアプリの名前指し停止はこの原文どおりで正しい。
//    あわせて ** の右結合と -2**2 = -(2**2) = -4 も同表の原文
//    （"The power operator is right-associative"）で照合した。
//    原文は公式 AutoHotkeyDocs リポジトリのローカルコピー
//    （SMALL レーンが取得した docs/Variables.htm）から引いた。
//
// 記録（裁定ではない）：
//  - R の型付き NA（NA_real_ 等）の if 文言はアプリの単一 NA センチネル
//    モデルの宣言済み帰結（js/types/r/index.js のコード内記録どおり）。
//    実 R の文言（"argument is not interpretable as logical"）との差は
//    観察として記録し、値の意味論（NA の伝播）は実物一致を固定する。
//  - WDL の and/or/if 厳密性は一次情報が無いため未確認のまま（r8 で固定済み）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function makeDef(id) {
  const d = getDefinition(id);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  const em = loaded?.engineModule;
  if (em && typeof em.applyAdvancedEngine === "function") {
    const hooked = em.applyAdvancedEngine(d, merged);
    if (hooked && hooked !== d) {
      if (typeof hooked.scan === "function") d.scan = hooked.scan;
      if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
    }
  }
  return d;
}
const dR = await makeDef("r");
const dIJ = await makeDef("imagej");
const dVBA = await makeDef("vba");
const dAHK = await makeDef("autohotkey");
const dPseudo = await makeDef("pseudo");
const dC = await makeDef("c");
const dCpp = await makeDef("cpp");
const dFX = await makeDef("powerapps");
const dJS = await makeDef("javascript");
const run = (d, code, model) => d.simulate(code, model ?? structuredClone(d.model.defaults));
const runAhk = (code) =>
  dAHK.simulate(code, structuredClone({ ...dAHK.model.defaults, event: null }));
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const varsOf = (r) => r.paths?.[0]?.vars || {};
const fxVal = async (expr) => {
  const r = await run(dFX, "Set(__r, " + expr + ")");
  assert.equal(errOf(r), null, expr);
  return varsOf(r).__r;
};

test("保持: R の連鎖比較は実 R のパースエラーと一致する名前指し停止", async () => {
  // 実 R 4.3.3: `3 > 2 > 1` は "unexpected '>'" のパースエラー（本試行で実測）。
  const r1 = await run(dR, "print(3 > 2 > 1)");
  assert.match(errOf(r1) ?? "", /unexpected '>'/);
  // 括弧で明示した形は実 R どおり FALSE（(3>2)=TRUE を 1 と比較）。
  const r2 = await run(dR, "print((3 > 2) > 1)");
  assert.equal(errOf(r2), null);
  assert.deepEqual(outOf(r2), ["c(FALSE)"]);
});

test("保持: R の repeat は式位置で NULL（バッチ50是正、実 R 照合）", async () => {
  assert.deepEqual(outOf(await run(dR, "print(repeat { break })")), ["NULL"]);
  const r = await run(dR, "y <- 0\nz <- repeat { y <- y + 1; if (y >= 3) break }\nprint(y)\nprint(z)");
  assert.equal(errOf(r), null);
  assert.deepEqual(outOf(r), ["c(3)", "NULL"]);
  assert.deepEqual(outOf(await run(dR, "print(c(1, repeat { break }))")), ["c(1)"]);
});

test("保持: R の NA 伝播は実物一致、型付き NA の文言差は宣言済みモデル帰結", async () => {
  assert.deepEqual(outOf(await run(dR, "print(NA && TRUE)")), ["NA"]);
  assert.deepEqual(outOf(await run(dR, "print(NA_real_ && TRUE)")), ["NA"]);
  assert.deepEqual(outOf(await run(dR, "print(is.na(NA_real_))")), ["c(TRUE)"]);
  // 文言は単一センチネルモデルの記録済み帰結としてピン留め（裁定ではない）。
  const r = await run(dR, 'if (NA_real_) print("yes")');
  assert.match(errOf(r) ?? "", /missing value where TRUE\/FALSE needed/);
});

test("保持: ImageJ の ^ は公式演算子表どおり bitwise XOR（累乗は pow）", async () => {
  assert.deepEqual(outOf(await run(dIJ, "print(2^3);")), ["1"]);
  assert.deepEqual(outOf(await run(dIJ, "print(2^3^2);")), ["3"]);
  assert.deepEqual(outOf(await run(dIJ, "print(pow(2,3));")), ["8"]);
});

test("保持: ImageJ の &&／|| は非短絡（未定義関数エラーが表面化する経路）", async () => {
  const r1 = await run(dIJ, "x = false && nosuchfn();");
  assert.match(errOf(r1) ?? "", /定義されていない関数/);
  const r2 = await run(dIJ, "x = true || nosuchfn();");
  assert.match(errOf(r2) ?? "", /定義されていない関数/);
});

test("保持: VBA の文字列条件位置は CBool 規則どおり（数値文字列は数値変換）", async () => {
  assert.deepEqual(outOf(await run(dVBA, 'Debug.Print CBool("0")')), ["False"]);
  assert.deepEqual(outOf(await run(dVBA, 'Debug.Print CBool("1")')), ["True"]);
  assert.match(errOf(await run(dVBA, 'Debug.Print CBool("abc")')) ?? "", /型が一致しません/);
  assert.match(errOf(await run(dVBA, 'If "abc" Then\n Debug.Print "yes"\nEnd If')) ?? "", /型が一致しません/);
  assert.deepEqual(outOf(await run(dVBA, 'If "1" Then\n Debug.Print "yes"\nEnd If')), ["yes"]);
  assert.deepEqual(outOf(await run(dVBA, 'If "0" Then\n Debug.Print "yes"\nEnd If')), []);
});

test("保持: AHK ?? は引数位置でも働き、右辺は遅延評価される", async () => {
  assert.equal(varsOf(await runAhk("r := Abs(noVar ?? -3)")).r, 3);
  assert.equal(varsOf(await runAhk('r := StrLen(noVar ?? "ab")')).r, 2);
  assert.equal(varsOf(await runAhk("x := 5\nr := Abs(x ?? -3)")).r, 5);
  // 左辺が設定済みなら右辺の 1/0 は評価されない。未設定なら表面化する。
  const lazy = await runAhk("x := 5\nr := x ?? (1/0)");
  assert.equal(errOf(lazy), null);
  assert.equal(varsOf(lazy).r, 5);
  assert.match(errOf(await runAhk("r := noVar ?? (1/0)")) ?? "", /0による除算/);
});

test("保持: AHK ?? の左辺は変数でなければならない（公式演算子表の原文どおり）", async () => {
  assert.match(errOf(await runAhk("o := {}\nr := o.missing ?? 7")) ?? "", /左辺は変数でなければなりません/);
  assert.match(errOf(await runAhk("a := [1,2]\nr := a[5] ?? 7")) ?? "", /左辺は変数でなければなりません/);
  // ?? の条件は IsSet であって真偽ではない（設定済みの 0／"" は保持される）。
  assert.equal(varsOf(await runAhk("x := 0\nr := x ?? 9")).r, 0);
  assert.equal(varsOf(await runAhk('x := ""\nr := x ?? 9')).r, "");
});

test("保持: AHK の ** は右結合で、単項マイナスより優先順位が高い（公式原文どおり）", async () => {
  assert.equal(varsOf(await runAhk("r := 2**3**2")).r, 512);
  assert.equal(varsOf(await runAhk("r := -2**2")).r, -4);
  assert.equal(varsOf(await runAhk("r := (-2)**2")).r, 4);
});

test("保持: 擬似言語の ÷ は切捨て、mod は被除数の符号", async () => {
  const r = await run(dPseudo, "整数型: q ← -13 ÷ 4\n整数型: r ← -13 mod 4\n整数型: s ← 13 mod -4", { globals: {}, args: [] });
  assert.equal(errOf(r), null);
  const v = varsOf(r);
  assert.equal(v.q, -3);
  assert.equal(v.r, -1);
  assert.equal(v.s, 1);
});

test("保持: C／C++ の ~・連鎖比較・% 符号・& と | の優先順位", async () => {
  const cpp = (body) => "#include <iostream>\nint main() {\n" + body + "\nreturn 0;\n}";
  const c = (body) => "#include <stdio.h>\nint main(void) {\n" + body + "\nreturn 0;\n}";
  assert.deepEqual(outOf(await run(dCpp, cpp("std::cout << ~5;"))), ["-6"]);
  assert.deepEqual(outOf(await run(dCpp, cpp("std::cout << ~0;"))), ["-1"]);
  assert.deepEqual(outOf(await run(dCpp, cpp("std::cout << (3 > 2 > 1);"))), ["0"]);
  assert.deepEqual(outOf(await run(dCpp, cpp("std::cout << (-13 % 4);"))), ["-1"]);
  assert.deepEqual(outOf(await run(dC, c('printf("%d", ~5);'))), ["-6"]);
  assert.deepEqual(outOf(await run(dC, c('printf("%d", 5 & 3 | 8);'))), ["9"]);
});

test("保持: Power Fx の Blank は等値で 0 と別、順序では 0 扱い（RG-645）", async () => {
  assert.equal(await fxVal("Blank() = 0"), false);
  assert.equal(await fxVal("Blank() <= 0"), true);
  assert.equal(await fxVal("Blank() < 1"), true);
});

test("保持: Power Fx のテキスト順序比較は折り畳み統一（XSEM-R8-2 是正の最終形）", async () => {
  assert.equal(await fxVal('"a" < "B"'), true);
  assert.equal(await fxVal('"a" <= "A"'), true);
  assert.equal(await fxVal('"a" = "A"'), true);
});

test("保持: JS の ?? と &&／|| の未括弧混在は SyntaxError 相当の停止（XSEM-R8-1 是正の最終形）", async () => {
  const bad = await run(dJS, "var a = null;\nvar b = 0;\nvar c = true;\nconsole.log(a ?? b || c);");
  assert.match(errOf(bad) ?? "", /括弧なしで混ぜて使えません/);
  const ok = await run(dJS, "var a = null;\nvar b = 0;\nvar c = true;\nconsole.log((a ?? b) || c);");
  assert.equal(errOf(ok), null);
  assert.deepEqual(outOf(ok), ["true"]);
});
