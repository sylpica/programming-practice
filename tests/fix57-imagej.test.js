/* 修正バッチ57・IJレーンの回帰テスト。
 * 対象: IJ-R14-01〜06（バッチ56是正 RG-908 の兄弟・残余・過剰表面）
 * ＋UC-IJ-R14-01 の裁定是正（ユーザー関数の単純呼び出し形の複合代入）。
 * 期待値の物差し: ImageJ 公式 Interpreter.java（v1.54p）の
 * getFactor()／getBooleanExpression()／getString()／getStringTerm()／
 * getStringExpression()／getExpressionType()／getIndex()／
 * doUserFunctionAssignment() と、Functions.java の substring()／
 * pad()／d2s()／toString(base)。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine as ijApply } from "../js/types/imagej/advanced-engine.js";

ijApply(ijDefinition);
const outsB = async (code) => {
  const r = await ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const errB = async (code) => {
  const r = await ijDefinition.simulate(code, structuredClone(ijDefinition.model.defaults));
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e;
};
const USER_ERR = /Numeric return value expected|文字列の戻り値/;
const NUM_ERR = /Numeric value expected|数値が必要な場所で/;

test("fix57 IJ-R14-01: ユーザー関数の文字列戻り値が条件位置で停止する", async () => {
  for (const code of [
    'function f() { return "1"; } if (f()) print("T"); else print("F");',
    'function f() { return "0"; } if (f()) print("T"); else print("F");',
    'function f() { return "1"; } while (f()) { print("once"); break; }',
    'function f() { return "1"; } x = (f()) ? 10 : 20; print(x);',
    'function f() { return "1"; } x = f() ? 10 : 20; print(x);',
  ]) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), USER_ERR, code);
  }
  // 対照: 文字列関数の条件は公式の s1 変換で進む。文字列リテラルも従来どおり。
  assert.deepEqual(await outsB('List.set("a", "true"); if (List.get("a")) print("T"); else print("F");'), ["T"]);
  assert.deepEqual(await outsB('if ("true") print("T");'), ["T"]);
  // 文位置・単純代入・文字列文脈は公式どおり無停止（バッチ56の固定を壊さない）。
  assert.deepEqual(await outsB('function f() { return "1"; } f(); print("done");'), ["done"]);
  assert.deepEqual(await outsB('function f() { return "1"; } x = f(); print(x);'), ["1"]);
  assert.deepEqual(await outsB('function f() { return "1"; } print(f()+1);'), ["11"]);
});

test("fix57 IJ-R14-01: ユーザー関数の文字列戻り値が &&／||／!／括弧／添字／三項枝で停止する", async () => {
  for (const code of [
    'function f() { return "1"; } print(f() && 1);',
    'function f() { return "1"; } print(1 && f());',
    'function f() { return "1"; } print(f() || 0);',
    'function f() { return "1"; } print(!f());',
    'function f() { return "1"; } print((f()));',
    'function f() { return "1"; } x = (f()); print(x);',
    'function f() { return "1"; } print((f())*2);',
    'function f() { return "1"; } print((f()+""));',
    'function f() { return "1"; } a = newArray(10, 20, 30); print(a[f()]);',
    'function f() { return "1"; } x = 1 ? f() : 0; print(x);',
    'function f() { return "1"; } x = 0 ? 0 : f(); print(x);',
  ]) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), USER_ERR, code);
  }
  // 数値を返すユーザー関数は従来どおり使える。
  assert.deepEqual(await outsB('function g() { return 3; } print((g()));'), ["3"]);
  assert.deepEqual(await outsB('function g() { return 3; } if (g() == 3) print("T");'), ["T"]);
});

test("fix57 IJ-R14-01/02: 比較は左辺の由来で決まる（公式の非対称）", async () => {
  // 左辺がユーザー関数なら右辺が文字列でも数値評価で停止する。
  const e = await errB('function f() { return "1"; } print(f() == "1");');
  assert.match(e.message + (e.cause || ""), USER_ERR);
  // 左辺が文字列定数なら右辺のユーザー関数は文字列として読まれる。
  assert.deepEqual(await outsB('function f() { return "1"; } print("1" == f());'), ["1"]);
  // 左辺が文字列関数で右辺が数値なら文字列比較（IJ-R14-02 の巻き戻し）。
  assert.deepEqual(await outsB('List.set("a", "abc"); print(List.get("a") < 2);'), ["0"]);
  assert.deepEqual(await outsB('List.set("a", "abc"); print(List.get("a") > 2);'), ["1"]);
  assert.deepEqual(await outsB('List.set("a", "abc"); print(List.get("a") == 2);'), ["0"]);
  assert.deepEqual(await outsB('print(String.trim("abc") < 2);'), ["0"]);
  // 対照: 数値文字列の左辺は従来どおり文字列比較。リテラル・変数も同じ。
  assert.deepEqual(await outsB('List.set("a", "10"); print(List.get("a") < 2);'), ["1"]);
  assert.deepEqual(await outsB('print("abc" < 2);'), ["0"]);
  assert.deepEqual(await outsB('s = "abc"; print(s < 2);'), ["0"]);
  // 右辺が文字列関数の数値比較は因子位置の停止を維持（R13-03 の固定）。
  const e2 = await errB('List.set("a", "abc"); print(2 < List.get("a"));');
  assert.match(e2.message + (e2.cause || ""), NUM_ERR);
  assert.deepEqual(await outsB('List.set("a", "x"); print(List.get("a") == "x");'), ["1"]);
});

test("fix57 IJ-R14-03: 添字位置で文字列関数の非数値の戻り値が停止する", async () => {
  const e = await errB('a = newArray(10, 20, 30); List.set("k", "abc"); print(a[List.get("k")]);');
  assert.match(e.message + (e.cause || ""), NUM_ERR);
  const e2 = await errB('a = newArray(10, 20, 30); List.set("k", "abc"); a[List.get("k")] = 99;');
  assert.match(e2.message + (e2.cause || ""), NUM_ERR);
  // 対照: 数値文字列の添字は変換して使う。リテラル・変数は NaN→0 の公式仕様。
  assert.deepEqual(await outsB('a = newArray(10, 20, 30); List.set("k", "2"); print(a[List.get("k")]);'), ["30"]);
  assert.deepEqual(await outsB('a = newArray(10, 20, 30); print(a["abc"]);'), ["10"]);
  assert.deepEqual(await outsB('a = newArray(10, 20, 30); s = "abc"; print(a[s]);'), ["10"]);
});

test("fix57 IJ-R14-04: 括弧で囲んだ文字列連結も数値文脈で変換を受ける", async () => {
  assert.deepEqual(await outsB('print(("true"+"")*1);'), ["1"]);
  assert.deepEqual(await outsB('x = ("true"+""); print(x);'), ["1"]);
  // 数値化できない連結は NaN（文字列のまま代入されない）。
  assert.deepEqual(await outsB('x = ("a"+"b"); print(x);'), ["NaN"]);
  assert.deepEqual(await outsB('s = "true"; print((s+"")*1);'), ["1"]);
  // 対照: 文字列文脈の括弧つき連結は従来どおり文字列。
  assert.deepEqual(await outsB('print(("a"+"b"));'), ["ab"]);
  assert.deepEqual(await outsB('print("x"+("a"+"b"));'), ["xab"]);
  // バッチ56の基本形は維持。
  assert.deepEqual(await outsB('print(("true")*1);'), ["1"]);
  assert.deepEqual(await outsB('print(pow(("true"), 2));'), ["1"]);
  assert.deepEqual(await outsB('print((1+2)*3);'), ["9"]);
});

test("fix57 IJ-R14-05: 文字列文脈の数値ランで括弧つき文字列因子が合算される", async () => {
  assert.deepEqual(await outsB('print(("2")+1);'), ["3"]);
  assert.deepEqual(await outsB('print(1+("2"));'), ["3"]);
  // 対照: 括弧なしは公式も連結。代入位置は従来どおり数値評価。
  assert.deepEqual(await outsB('print("2"+1);'), ["21"]);
  assert.deepEqual(await outsB('print(1+"2");'), ["12"]);
  assert.deepEqual(await outsB('x = ("2")+1; print(x);'), ["3"]);
});

test("fix57 IJ-R14-06: 引数検査の対象漏れ（substring／pad／d2s／toHex／メソッド形）が停止する", async () => {
  for (const code of [
    'List.set("a", "abc"); print(substring("abcdef", List.get("a"), 2));',
    'List.set("a", "abc"); print(String.pad("x", List.get("a")));',
    'List.set("a", "abc"); print(d2s(List.get("a"), 2));',
    'List.set("a", "abc"); print(d2s(1.5, List.get("a")));',
    'List.set("a", "abc"); print(toHex(List.get("a")));',
    'List.set("a", "abc"); print(toBinary(List.get("a")));',
    's = "abcdef"; List.set("a", "abc"); print(s.substring(List.get("a"), 2));',
    's = "abcdef"; List.set("a", "abc"); print(s.charAt(List.get("a")));',
    'List.set("a", "abc"); print(getPixel(List.get("a"), 0));',
  ]) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), NUM_ERR, code);
  }
  // ユーザー関数の戻り値も同位置で止まる。
  const e = await errB('function f() { return "abc"; } print(substring("abcdef", f(), 2));');
  assert.match(e.message + (e.cause || ""), USER_ERR);
  // 対照: 通常の数値引数は従来どおり。文字列引数の関数は対象外。
  assert.deepEqual(await outsB('print(substring("abcdef", 1, 3));'), ["bc"]);
  assert.deepEqual(await outsB('print(d2s(1.5, 2));'), ["1.50"]);
  assert.deepEqual(await outsB('print(toHex(255));'), ["ff"]);
  assert.deepEqual(await outsB('s = "abcdef"; print(s.substring(1, 2));'), ["b"]);
  assert.deepEqual(await outsB('List.set("a", "abc"); print(parseInt(List.get("a")));'), ["NaN"]);
});

test("fix57 UC-IJ-R14-01: ユーザー関数の単純呼び出し形の複合代入は公式どおり停止する", async () => {
  // 公式 doUserFunctionAssignment が "'=' expected" で止める（戻り値の型によらない）。
  for (const code of [
    'function f() { return "1"; } x = 1; x += f(); print(x);',
    'function f() { return "1"; } x = 2; x *= f(); print(x);',
    'function f() { return 5; } x = 1; x += f(); print(x);',
  ]) {
    const e = await errB(code);
    assert.match(e.message + (e.cause || ""), /'=' expected|複合代入は使えません/, code);
  }
  // 右辺が式の形は数値経路の因子検査で止まる。
  const e = await errB('function f() { return "1"; } x = 1; x += f()+0; print(x);');
  assert.match(e.message + (e.cause || ""), USER_ERR);
  // 対照: 通常の複合代入と文字列関数の += は従来どおり（保持範囲）。
  assert.deepEqual(await outsB('x = 5; x += 3; print(x);'), ["8"]);
  assert.deepEqual(await outsB('s = "a"; List.set("k", "bc"); s += List.get("k"); print(s);'), ["abc"]);
});

test("fix57 IJ-R14 回帰対照: バッチ56の固定群が壊れていない", async () => {
  assert.deepEqual(await outsB('print(!"1"+0);'), ["0"]);
  assert.deepEqual(await outsB('print(-"3"+1);'), ["-2"]);
  assert.deepEqual(await outsB('print(("1"==1)+1);'), ["2"]);
  assert.deepEqual(await outsB('print(-"abc");'), ["NaN"]);
  assert.deepEqual(await outsB('List.set("a", "NaN"); print(-List.get("a"));'), ["NaN"]);
  assert.deepEqual(await outsB('List.set("a", "3"); print(-List.get("a"));'), ["-3"]);
  const e = await errB('print(+3);');
  assert.match(e.message + (e.cause || ""), /Number or numeric function expected|単項の「\+」/);
});
