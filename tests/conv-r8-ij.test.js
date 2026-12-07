import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

// CONV-R8-IJ（収束判定ラウンド第7試行・IJ レーン）の回帰テスト。
// 期待値は一次情報（公式 Functions.java／Interpreter.java、v1.54p と
// master で同一であることを確認）から導いた:
// - D-R8-1 文字列メソッド集合: Interpreter.runStringFunction／
//   getNumericStringFunction にあるのは length／contains／charAt／
//   indexOf／lastIndexOf／startsWith／endsWith／matches／substring／
//   replace／replaceAll／toLowerCase／toUpperCase／trim。
//   replaceAll は実在（Functions.replace へ委譲）するのに従来は
//   「ImageJ にも存在しない名前です」という虚偽の原因で拒否していた。
//   split／toString は関数形のみでメソッド形は無いのに受理していた。
//   配列の length() も括弧を消費しない（runNumericFunction）ため
//   エラーが正しい（プロパティ形 a.length は有効。文字列の s.length()
//   は getParens を伴い有効）。
// - D-R8-2 代入の右辺型の振り分け: Interpreter.doAssignment は右辺の型で
//   振り分ける。doArrayElementAssignment は型チェックが演算子より先で、
//   右辺が配列なら（= でも）"Arrays of arrays not supported"、複合代入で
//   右辺が文字列／配列なら "'=' expected" エラー。第6試行 D-R7-4 の
//   「要素への複合代入は常に数値処理」はデフォルト分岐だけの読みだった。
//   スカラーへの複合代入で右辺が配列なら doArrayAssignment 経由で
//   "'=' expected" エラー（= の配列代入は通常の配列代入）。
// - D-R8-3 呼び出し結果への直接添字: getFactor／getStringTerm は
//   呼び出しの直後の '[' を消費しないため構文エラーになる。
// - D-R8-4 substring の開始位置>終了位置は "beginIndex>endIndex"
//   エラーで、長さ超過とは原因が違う。
// - D-R8-5 Table.save の保存形式: ResultsTable.saveAs は見出し行＋
//   タブ区切り行を書く（saveColumnHeaders の既定は有効）。従来は内容を
//   持たず、Table.open が読み戻せなかった。
// 詳細は docs/audit/CONV-R8-IJ.md。
const ij = ijDefinition;

const runB = async (code) => ij.simulate(code, structuredClone(ij.model.defaults));
const outsB = async (code) => {
  const r = await runB(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const errB = async (code) => {
  const r = await runB(code);
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e.message || String(e);
};

test("CONV-R8 D-R8-1: s.replaceAll は実在の文字列メソッドとして動く", async () => {
  assert.equal((await outsB('s = "a1b2"; print(s.replaceAll("[0-9]", "#"));'))[0], "a#b#");
  assert.equal((await outsB('s = "abc"; print(s.replaceAll("a.c", "X"));'))[0], "X");
});

test("CONV-R8 D-R8-1: split／toString のメソッド形は真の原因で止まる", async () => {
  assert.match(await errB('s = "a,b"; print(s.split(","));'), /split はメソッド形式では使えません/);
  assert.match(await errB('s = "abc"; print(s.toString());'), /toString はメソッド形式では使えません/);
  // 関数形は従来どおり動く
  assert.equal((await outsB('p = split("a,b", ","); print(p[1]);'))[0], "b");
  assert.equal((await outsB('print(toString(42));'))[0], "42");
});

test("CONV-R8 D-R8-1: 配列の length() は止まり、a.length と s.length() は動く", async () => {
  assert.match(await errB("a = newArray(1, 2, 3); print(a.length());"), /length はメソッド形式では使えません/);
  assert.equal((await outsB("a = newArray(1, 2, 3); print(a.length);"))[0], "3");
  assert.equal((await outsB('s = "abc"; print(s.length());'))[0], "3");
  assert.equal((await outsB('s = "abc"; print(s.length);'))[0], "3");
});

test("CONV-R8 D-R8-2: 配列要素への複合代入で文字列の右辺は止まる", async () => {
  assert.match(await errB('a = newArray(1, 2); a[0] += "5";'), /配列要素への複合代入に文字列は使えません/);
  assert.match(await errB('a = newArray(1, 2); a[0] -= "1";'), /配列要素への複合代入に文字列は使えません/);
  assert.match(await errB('t = "5"; a = newArray(1, 2); a[0] += t;'), /配列要素への複合代入に文字列は使えません/);
  // 数値の右辺の複合代入と、文字列要素への = 代入は従来どおり動く
  assert.equal((await outsB("a = newArray(1, 2); a[0] += 5; print(a[0]);"))[0], "6");
  assert.equal((await outsB('sa = newArray("a", "b"); sa[0] = "z"; print(sa[0]);'))[0], "z");
});

test("CONV-R8 D-R8-2: 配列の要素に配列は代入できず、スカラーへの複合代入の右辺の配列も止まる", async () => {
  assert.match(await errB("a = newArray(1, 2); a[0] = newArray(7, 8);"), /配列の要素に配列は代入できません/);
  assert.match(await errB('a = newArray(1, 2); b = split("7,8", ","); a[0] = b;'), /配列の要素に配列は代入できません/);
  assert.match(await errB("x = 0; x += newArray(1, 2);"), /配列への複合代入は使えません/);
  // スカラーへの = の配列代入は通常の配列代入として動く
  assert.equal((await outsB("x = newArray(1, 2); print(x[1]);"))[0], "2");
});

test("CONV-R8 D-R8-3: 呼び出し結果への直接添字は止まる", async () => {
  assert.match(await errB('print(split("a,b", ",")[1]);'), /呼び出しの結果に直接添字は使えません/);
  assert.match(await errB("print(newArray(10, 20)[1]);"), /呼び出しの結果に直接添字は使えません/);
  assert.match(await errB("function f() { return newArray(7, 8); } print(f()[1]);"), /呼び出しの結果に直接添字は使えません/);
  // 変数経由の添字は従来どおり動く
  assert.equal((await outsB("a = newArray(10, 20); print(a[1]);"))[0], "20");
});

test("CONV-R8 D-R8-4: substring の開始位置>終了位置は専用の原因で止まる", async () => {
  assert.match(await errB('print(substring("hello", 3, 2));'), /開始位置が終了位置より後になっています/);
  assert.match(await errB('s = "hello"; print(s.substring(3, 2));'), /開始位置が終了位置より後になっています/);
  // フィニッシャー検証で追加: Functions.substring は index1>index2 を範囲検査より
  // 先に符号条件なしで判定するため、負の位置が絡んでも begin>end が真の原因
  assert.match(await errB('print(substring("hello", 2, -1));'), /開始位置が終了位置より後になっています/);
  assert.match(await errB('print(substring("hello", -1, -2));'), /開始位置が終了位置より後になっています/);
  assert.match(await errB('s = "hello"; print(s.substring(2, -1));'), /開始位置が終了位置より後になっています/);
  // 長さ超過は従来の原因のまま、正常範囲は従来どおり動く
  assert.match(await errB('print(substring("hello", 0, 9));'), /文字列の長さ（5）を超えています/);
  assert.equal((await outsB('print(substring("hello", 1, 3));'))[0], "el");
});

// ---- 高度モード（共有エンジン＋状態エンジン） ----
applyAdvancedEngine(ijDefinition);
const runA = async (code) => ij.simulate(code, structuredClone(ij.model.defaults));
const outsA = async (code) => {
  const r = await runA(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const errA = async (code) => {
  const r = await runA(code);
  const e = r.error || (r.paths[0] && r.paths[0].error);
  assert.ok(e, `${code} はエラーで止まるはず`);
  return e.message || String(e);
};

test("CONV-R8 D-R8-5: Table.save → Table.open の往復が読み戻せる", async () => {
  // 保存後に元の表を消しても読み戻せる
  assert.equal((await outsA('Table.create("T"); Table.set("A", 0, 42); Table.save("/data/t.csv"); Table.reset("T"); Table.open("/data/t.csv"); print(Table.get("A", 0));'))[0], "42");
  // 別の表が現在の状態でも、開いた表が現在の表になる
  assert.equal((await outsA('Table.create("T"); Table.set("A", 0, 42); Table.save("/data/t.csv"); Table.create("U"); Table.open("/data/t.csv"); print(Table.get("A", 0));'))[0], "42");
  // 保存内容はテキストとして読める。D-R9-5（収束判定ラウンド第8試行）で
  // 是正: 保存先が .csv のため、実 ImageJ（ResultsTable.saveAs）どおり
  // カンマ区切りになり、見出し行の先頭セルは半角スペース。以降の期待値は
  // 新規取得した ResultsTable.java 原典に基づく
  const text = (await outsA('Table.create("T"); Table.set("A", 0, 42); Table.save("/data/t.csv"); print(File.openAsString("/data/t.csv"));'))[0];
  assert.match(text, / ,Label,A\n/);
  assert.match(text, /42/);
});

test("CONV-R8 高度でも共有エンジンの是正が効く", async () => {
  assert.match(await errA('a = newArray(1, 2); a[0] += "5";'), /配列要素への複合代入に文字列は使えません/);
  assert.equal((await outsA('s = "a1b2"; print(s.replaceAll("[0-9]", "#"));'))[0], "a#b#");
});
