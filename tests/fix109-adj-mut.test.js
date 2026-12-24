import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";
import { definition as cmdDef } from "../js/types/cmd/index.js";

// バッチ109 adj レーン項目3：G-02 生存ミュータント18件（g01 台帳）を殺す
// テスト固定。期待値は実 CPython 3.12.3／実 cmd 規則／各正本仕様で裏付け。
// 製品コードは変更しない（テスト検出力の欠陥への対処）。

const py = getDefinition("python");
const pyrun = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const pyouts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const single = async (code, want) => {
  const r = await pyrun(code);
  assert.deepEqual(pyouts(r), [want], code);
};

/* ---- cmd 存続3件 ---- */

test("fix109-adj G02-A2: cmd set /a シフト数 32 は範囲外として停止する（31 は境界値で計算）", () => {
  const run = (code) => cmdDef.simulate(code, structuredClone(cmdDef.model.defaults));
  const errs = (r) => [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => String(e.message || e));
  const r32 = run('set /a "N=1<<32"\necho %N%');
  assert.ok(errs(r32).some((e) => e.includes("シフト数が0〜31の範囲外")), errs(r32).join());
  const r31 = run('set /a "N=1<<31"\necho %N%');
  assert.deepEqual(r31.paths.map((p) => p.outputs.map((o) => o.text)), [["-2147483648"]]);
});

test("fix109-adj G02-P2: cmd 対応する ( のない ) は専用メッセージで停止する", () => {
  const run = (code) => cmdDef.simulate(code, structuredClone(cmdDef.model.defaults));
  const errs = (r) => [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => String(e.message || e));
  for (const code of ["echo a)", "echo (a))"]) {
    assert.ok(errs(run(code)).some((e) => e.includes("対応する ( がありません")), code);
  }
});

test("fix109-adj G02-P3: cmd & 連結は読み取り時展開（同一行の set は echo に見えない）", () => {
  const run = (code) => cmdDef.simulate(code, structuredClone(cmdDef.model.defaults));
  const r = run("set X=1\nset X=2 & echo %X%");
  assert.deepEqual(r.paths.map((p) => p.outputs.map((o) => o.text)), [["1"]]);
  const r2 = run("set X=1\nset X=2\necho %X%");
  assert.deepEqual(r2.paths.map((p) => p.outputs.map((o) => o.text)), [["2"]]);
});

/* ---- python EXACT 群（M107-1/2/3/4/6/7/8/12/13/14） ---- */

test("fix109-adj G02-M107-1: int.as_integer_ratio は巨大整数でも正確", async () => {
  await single("print((2**64).as_integer_ratio())", "(18446744073709551616, 1)");
  await single("print((2**64 + 2).as_integer_ratio())", "(18446744073709551618, 1)");
});

test("fix109-adj G02-M107-2: hex/bin/oct は正確整数の全桁を返す", async () => {
  await single("print(hex(2**64))", "0x10000000000000000");
  await single("print(oct(2**64 + 1))", "0o2000000000000000000001");
  await single("print(bin(-(2**64)))", "-0b10000000000000000000000000000000000000000000000000000000000000000");
});

test("fix109-adj G02-M107-3: bit_length は 2^64-1 で 64（double 丸めでは 65 になる形）", async () => {
  await single("print((2**64 - 1).bit_length())", "64");
  await single("print((2**64).bit_length())", "65");
});

test("fix109-adj G02-M107-4: math.gcd は正確整数の引数を低位まで使う", async () => {
  await single("import math\nprint(math.gcd(2**70 + 1, 2**70 - 1))", "1");
  await single("import math\nprint(math.gcd(2**70 + 2, 4))", "2");
});

test("fix109-adj G02-M107-6/7: Fraction は正確整数の分子を保持する", async () => {
  await single("from fractions import Fraction\nprint(Fraction(2**64 + 1, 3))", "18446744073709551617/3");
  await single("from fractions import Fraction\nprint(Fraction(2**64 + 1))", "18446744073709551617");
  await single("from fractions import Fraction\nprint(Fraction(2**64 + 1, 2**64 + 1))", "1");
  // M107-7 到達表面：numerator／as_integer_ratio は g1 intVal（EXACT 構築子）経由
  await single("from fractions import Fraction\nprint(Fraction(2**64 + 1, 3).numerator)", "18446744073709551617");
  await single("from fractions import Fraction\nprint(Fraction(2**64 + 1, 3).as_integer_ratio())", "(18446744073709551617, 3)");
});

test("fix109-adj G02-M107-8: Decimal（文字列経由）の as_integer_ratio は正確", async () => {
  await single("from decimal import Decimal\nprint(Decimal('100000000000000000000').as_integer_ratio())", "(100000000000000000000, 1)");
  await single("from decimal import Decimal\nprint(Decimal('9007199254740993').as_integer_ratio())", "(9007199254740993, 1)");
});

test("fix109-adj G02-M107-12: format の符号付き整形は正確整数の絶対値を使う", async () => {
  await single("print(format(2**64, '+d'))", "+18446744073709551616");
  await single("print(f'{-(2**64):d}')", "-18446744073709551616");
  await single("print(format(-(2**64), 'd'))", "-18446744073709551616");
});

test("fix109-adj G02-M107-13: int.from_bytes は安全域外でも正確値を返す", async () => {
  await single("print(int.from_bytes(b'\\xff\\xff\\xff\\xff\\xff\\xff\\xff\\xff\\xff', 'big'))", "4722366482869645213695");
});

test("fix109-adj G02-M107-14: bytes %d は正確整数の全桁を使う", async () => {
  await single("print(b'%d' % (2**64))", "b'18446744073709551616'");
  await single("print(b'%d' % (2**64 + 1))", "b'18446744073709551617'");
});

/* ---- LIMITS.source 群（M107-9/10, M108-1/2/3） ---- */

const LONG = "x".repeat(100001);
const LIMIT_MSG = "コードは100000文字以内にしてください";
const limErr = async (type, code) => {
  const def = getDefinition(type);
  const model = def.model && def.model.defaults ? structuredClone(def.model.defaults) : {};
  const r = await def.simulate(code, model);
  return r && r.error ? String(r.error.message || r.error) : "";
};

test("fix109-adj G02-M107-9: 擬似言語のソース長上限（100,001字は名指し拒否・短い入力は素通り）", async () => {
  assert.ok((await limErr("pseudo", "# " + LONG + "\n表示する(1)")).includes(LIMIT_MSG));
  assert.ok(!(await limErr("pseudo", "表示する(1)")).includes(LIMIT_MSG));
});

test("fix109-adj G02-M107-10: CloudFormation のソース長上限", async () => {
  assert.ok((await limErr("cloudformation", LONG)).includes(LIMIT_MSG));
  assert.ok(!(await limErr("cloudformation", "{}")).includes(LIMIT_MSG));
});

test("fix109-adj G02-M108-1: Power Automate（ローカル）のソース長上限", async () => {
  assert.ok((await limErr("powerautomate", LONG)).includes(LIMIT_MSG));
  assert.ok(!(await limErr("powerautomate", "{}")).includes(LIMIT_MSG));
});

test("fix109-adj G02-M108-2: Power Automate（クラウド）のソース長上限", async () => {
  assert.ok((await limErr("powerautomatecloud", LONG)).includes(LIMIT_MSG));
  assert.ok(!(await limErr("powerautomatecloud", "{}")).includes(LIMIT_MSG));
});

test("fix109-adj G02-M108-3: UiVision のソース長上限", async () => {
  assert.ok((await limErr("uivision", LONG)).includes(LIMIT_MSG));
  assert.ok(!(await limErr("uivision", "{}")).includes(LIMIT_MSG));
});
