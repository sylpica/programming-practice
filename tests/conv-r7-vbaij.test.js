import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

// CONV-R7-VBAIJ（収束判定ラウンド第6試行・VBA-IJ レーン）の回帰テスト。
// 期待値は一次情報から導いた:
// - D-R7-1 toString の第2引数: Functions.java（v1.54p／master とも同一）の
//   doToString は IJ.d2s(n, digits) で整形する。第1引数が文字列の場合は
//   Tools.parseDouble で読み、読めなければ IJ.d2s(NaN, digits) = "NaN"。
// - D-R7-2 添字読み: Interpreter.java の getArrayElement は配列でない変数に
//   対し "Array expected" エラー。要素代入側と同じく確定した非配列は止める。
// - D-R7-3 matches の関数形式: 公式には matches(string, regex) があるが
//   本アプリはメソッド形式のみ対応（項目 note で開示）。引数個数ではなく
//   真の原因で止める（R23-N13 の charAt／contains と同一文面方式）。
// - D-R7-4 複合代入の振り分け: Interpreter.doAssignment は右辺の型で
//   doStringAssignment（文字列）／数値代入に振り分ける。文字列側の複合
//   代入は +=（連結）だけで、-= 等は "'=' or '+=' expected" エラー。
//   左辺の型は問わない（数値変数への n += "2" は文字列 "12" になる）。
//   配列要素への複合代入は doArrayElementAssignment が常に数値処理。
//   → 第7試行 D-R8-2 で訂正: 型チェックが先行し、文字列／配列の右辺は
//     エラーになる（CONV-R8-IJ.md に一次情報の証拠）。
// - D-R7-5 未定義変数への複合代入: 数値側の getAssignmentExpression は
//   v==null なら 0.0 で変数を作る。文字列側の doStringAssignment は
//   "Undefined identifier" エラー。
// 詳細は docs/audit/CONV-R7-VBAIJ.md。
const vba = getDefinition("vba");
applyAdvancedEngine(ijDefinition);
const ij = ijDefinition;

const irun = async (code) => ij.simulate(code, structuredClone(ij.model.defaults));
const iouts = async (code) => {
  const r = await irun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const i1 = async (code) => (await iouts(code))[0];
const ierr = async (code) => {
  const r = await irun(code);
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e.message || String(e);
};

test("CONV-R7 D-R7-1: toString の第2引数は d2s と同じ整形になる（doToString）", async () => {
  assert.equal(await i1("print(toString(3.14159, 2));"), "3.14");
  assert.equal(await i1("print(toString(3.14159, 0));"), "3");
  assert.equal(await i1("print(toString(3.14159, 1));"), "3.1");
  assert.equal(await i1("print(toString(3.14159, 5));"), "3.14159");
  assert.equal(await i1("print(toString(12345.678, 2));"), "12345.68");
  assert.equal(await i1("print(toString(0.000123456, 2));"), "0.00");
  assert.equal(await i1("print(toString(2.5, 0));"), "3");
  // 文字列の第1引数も数値として読んで整形する
  assert.equal(await i1('print(toString("3.14159", 2));'), "3.14");
  assert.equal(await i1('print(toString("abc", 2));'), "NaN");
  // 負の桁数は指数表記（d2s と一致）
  assert.equal(await i1("print(toString(12345.678, -2));"), "1.23E4");
  // NaN／Infinity も d2s と同じ
  assert.equal(await i1("print(toString(0/0, 2));"), "NaN");
  assert.equal(await i1("print(toString(1/0, 2));"), "Infinity");
  // 1引数形は不変
  assert.equal(await i1("print(toString(42));"), "42");
  assert.equal(await i1('print(toString("hello"));'), "hello");
  // CONV-R8-IJ 修正（第7試行 D-R8-1）: メソッド形 s.toString() は実 ImageJ に
  // 無い（Interpreter.runStringFunction に toString の分岐が無く "String
  // function expected" エラー）。第6試行時点の「メソッド形は不変」は誤りで、
  // 一次情報に基づき期待値を是正した。証拠は docs/audit/CONV-R8-IJ.md。
  assert.match(await ierr('s = "x"; print(s.toString());'), /toString はメソッド形式では使えません/);
});

test("CONV-R7 D-R7-2: 配列でない確定値への添字読みはエラーで止まる（Array expected）", async () => {
  assert.match(await ierr('s = "abc"; print(s[0]);'), /配列でないものを添字で読むことはできません/);
  assert.match(await ierr("n = 5; print(n[0]);"), /配列でないものを添字で読むことはできません/);
  assert.match(await ierr('s = "abc"; x = s[0] + 1; print(x);'), /配列でないものを添字で読むことはできません/);
  // 配列の読みと範囲外エラーは不変
  assert.equal(await i1("a = newArray(1, 2); print(a[1]);"), "2");
  assert.match(await ierr("a = newArray(1, 2); print(a[5]);"), /配列の範囲外/);
});

test("CONV-R7 D-R7-3: matches の関数形式は引数個数ではなく真の原因で止まる", async () => {
  assert.match(await ierr('print(matches("abc", "a.*"));'), /matches は関数形式では使えません/);
  assert.match(await ierr('print(matches("abc"));'), /matches は関数形式では使えません/);
  // メソッド形式は不変
  assert.equal(await i1('s = "abc123"; print(s.matches(".*[0-9].*"));'), "true");
  // R23-N13 の既存特別扱いも不変
  assert.match(await ierr('print(charAt("abc", 0));'), /charAt は関数形式では使えません/);
  assert.match(await ierr('print(contains("abc", "b"));'), /contains は関数形式では使えません/);
});

test("CONV-R7 D-R7-4: 複合代入は右辺の型で文字列連結／数値演算に振り分けられる", async () => {
  // 文字列式の右辺 + += は連結（左辺の型は問わない）
  assert.equal(await i1('s = "a"; s += "b"; print(s);'), "ab");
  assert.equal(await i1('s = "a"; t = "b"; s += t; print(s);'), "ab");
  assert.equal(await i1('s = "a"; s += substring("xyz", 0, 1); print(s);'), "ax");
  assert.equal(await i1('s = "5"; s += "2"; print(s);'), "52");
  assert.equal(await i1('n = 1; n += "2"; print(n);'), "12");
  assert.equal(await i1('n = 1; n += "2"; print(n + 1);'), "121");
  assert.equal(await i1('s = "10"; s += "5"; print(s + 1);'), "1051");
  assert.equal(await i1('s = "a"; u = "b"; v = "c"; s += u + v; print(s);'), "abc");
  assert.equal(await i1('s = "a"; s += toString(5); print(s);'), "a5");
  // 文字列式の右辺 + += 以外はエラー
  assert.match(await ierr('s = "a"; s -= "b";'), /文字列への複合代入は \+= だけです/);
  assert.match(await ierr('n = 6; n -= "2";'), /文字列への複合代入は \+= だけです/);
  assert.match(await ierr('n = 6; n *= "2";'), /文字列への複合代入は \+= だけです/);
  // 数値式の右辺は従来どおり数値演算（文字列左辺は数値として読む）
  assert.equal(await i1('s = "5"; s += 1; print(s);'), "6");
  assert.equal(await i1('s = "a"; s *= 2; print(s);'), "NaN");
  assert.equal(await i1("n = 6; n /= 2; print(n);"), "3");
  // CONV-R8-IJ 修正（第7試行 D-R8-2）: 配列要素への複合代入も右辺の型で
  // 弾かれる（doArrayElementAssignment は型チェックが演算子より先で、
  // 右辺が文字列なら "'=' expected" エラー）。第6試行の「常に数値処理」は
  // デフォルト分岐だけを見た不完全な読みだった。数値の右辺は数値処理のまま。
  // 一次情報の証拠は docs/audit/CONV-R8-IJ.md。
  assert.match(await ierr('a = newArray(1, 2); a[0] += "5";'), /配列要素への複合代入に文字列は使えません/);
  assert.equal(await i1("a = newArray(1, 2); a[0] += 5; print(a[0]);"), "6");
});

test("CONV-R7 D-R7-5: 未定義変数への複合代入は数値側が 0 から始め、文字列側はエラー", async () => {
  assert.equal(await i1("q += 1; print(q);"), "1");
  assert.equal(await i1("q -= 1; print(q);"), "-1");
  assert.equal(await i1("q *= 3; print(q);"), "0");
  assert.match(await ierr('q += "a"; print(q);'), /変数 q は、まだ値が代入されていません/);
  // 未定義変数の通常の読みは従来どおりエラー
  assert.match(await ierr("print(q);"), /変数 q は、まだ値が代入されていません/);
  // 定義済み変数は不変
  assert.equal(await i1("x = 5; x += 1; print(x);"), "6");
});
