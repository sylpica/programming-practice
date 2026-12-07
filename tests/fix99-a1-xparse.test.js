import { test } from "node:test";
import assert from "node:assert/strict";
import { parseExpression } from "../js/core/script.js";

// バッチ99 クラスタA1: F23-XPARSE-01 — 共有パーサ直通経路で小文字 l 接尾辞が
// NaN 化する（ハンク1×ハンク2の不整合）。除去クラスに小文字 l/f を含める。
// 期待値は実 C の整数リテラル意味論（1l/1ll とも値 1）。

test("fix99-a1 XPARSE-01 小文字 l 接尾辞が NaN にならない", () => {
  for (const lit of ["1l", "1ll", "1lL", "1Ll", "1L", "1LL"]) {
    const ast = parseExpression(lit, "c");
    assert.equal(ast.k, "literal", lit);
    assert.equal(ast.value, 1, lit + " -> " + ast.value);
  }
  const ast2 = parseExpression("5e2l", "c");
  assert.equal(ast2.value, 500);
  // バッチ100 XPARSE 是正（CP0-X 裁定、実 g++ 13.3.0 で全形拒否を確認）：
  // 浮動小数＋ll 接尾辞は実 C／C++ で不正なため、旧ピン（2.5ll→2.5 の受理）を
  // 拒否側へ変更する。整数＋ll（1ll 等、上記）は従来どおり受理する。
  assert.throws(() => parseExpression("2.5ll", "cpp"));
});

test("fix99-a1 XPARSE-01 隣接形（大文字・f 接尾辞）は従来どおり", () => {
  assert.equal(parseExpression("1LL", "c").value, 1);
  assert.equal(parseExpression("1.5f", "c").value, 1.5);
  assert.equal(parseExpression("42", "c").value, 42);
});
