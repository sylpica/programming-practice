import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as ijDefinition } from "../js/types/imagej/index.js";
import { applyAdvancedEngine } from "../js/types/imagej/advanced-engine.js";

// CONV-R9-IJ（収束判定ラウンド第8試行・IJ レーン）の回帰テスト。
// 期待値は一次情報（公式 Interpreter.java／Functions.java／ResultsTable.java／
// MacroConstants.java を v1.54p タグと master から新規取得して照合）から導いた:
// - D-R9-1 後置「.」の受理範囲: メソッドや .length を付けられる一次式は
//   文字列変数・文字列の配列要素（lookupStringVariable／getFactor の WORD
//   経路）と文字列関数の戻り値（STRING_FUNCTION 経路。続けられるのは
//   数値を返すメソッドと .length だけ）だけ。メソッドの結果（連結）、
//   配列を返す関数・ユーザー関数の結果、文字列リテラルへの直接付加は
//   実 ImageJ ではエラーになるのに、従来は値を持ってしまっていた
//   （D-R8-3 の兄弟表面）。
// - D-R9-2 indexOf の開始位置: Functions.indexOf は開始位置が明示された
//   場合に checkIndex（0〜長さ−1）を必ず適用し、範囲外はエラー。
//   従来は JS の indexOf にそのまま渡していた（メソッド形・関数形とも）。
// - D-R9-3 括弧なしメソッド: toLowerCase／toUpperCase／trim は実 ImageJ
//   でも括弧なしで値を持つ（runStringFunction の getParens は任意）。
//   従来は未確定値になっていた。
// - D-R9-4 数値レシーバ: R30-N23 の「メソッドのレシーバも文字列化される」
//   は原典の読み違い。数値変数は lookupStringVariable で文字列にならず、
//   getFactor→runNumericFunction が "Array or string expected" エラーに
//   なる（文字列化は文字列関数の引数と連結の項だけ）。
// - D-R9-5 Table.save／open の形式: ResultsTable.saveAs／open 原典どおり
//   （見出し先頭セルは半角スペース、.csv はカンマ区切り＋引用、見出しなし
//   保存の直列化、showRowNumbers／showRowIndexes の反映、open の全数値
//   1行目＝データ規則、行番号列の印は半角スペース／タブ始まり）。
// - D-R9-6 File.openAsRawString のバイト数: .txt を全量読むのは個数が
//   未指定のときだけ（Functions.openAsRawString の !specifiedMax 条件）。
// - D-R9-7 setFont("user"): 公式ドキュメントと Functions.setFont の
//   name.equals("user") 分岐にある1引数形式を、項目の caution が案内して
//   いるのに引数個数の虚偽原因で拒否していた。
// 詳細は docs/audit/CONV-R9-IJ.md。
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

test("CONV-R9 D-R9-1: メソッド結果・リテラル・配列関数結果への直接メソッドは止まる", async () => {
  assert.match(await errB('s = "hello"; print(s.substring(0, 2).length());'), /直接メソッドや .length は使えません/);
  assert.match(await errB('s = "HELLO"; print(s.toLowerCase().length());'), /直接メソッドや .length は使えません/);
  assert.match(await errB('print("hello".length());'), /直接メソッドや .length は使えません/);
  assert.match(await errB('print("hello".length);'), /直接メソッドや .length は使えません/);
  assert.match(await errB('print(split("a,b", ",").length);'), /直接メソッドや .length は使えません/);
  assert.match(await errB('print(newArray(1, 2).length);'), /直接メソッドや .length は使えません/);
  assert.match(await errB('function f() { return "hello"; } print(f().length());'), /直接メソッドや .length は使えません/);
  assert.match(await errB('function f() { return "hello"; } print(f().substring(0, 2));'), /直接メソッドや .length は使えません/);
});

test("CONV-R9 D-R9-1: 文字列関数の結果への数値メソッドと、変数・要素へのメソッドは従来どおり動く", async () => {
  assert.equal((await outsB('print(substring("hello", 0, 2).length());'))[0], "2");
  assert.equal((await outsB('x = substring("hello", 0, 2).length(); print(x);'))[0], "2");
  assert.equal((await outsB('print(d2s(3.5, 2).length);'))[0], "4");
  assert.equal((await outsB('sa = split("a,bb", ","); print(sa[1].length());'))[0], "2");
  assert.equal((await outsB('sa = split("a,bb", ","); print(sa[1].substring(0, 1));'))[0], "b");
  // 文字列を返すメソッドを文字列関数の結果へ続けることはできない
  assert.match(await errB('t = substring("hello", 0, 2).toUpperCase();'), /文字列関数の結果に toUpperCase は続けられません/);
});

test("CONV-R9 D-R9-2: indexOf の開始位置が範囲外ならメソッド形・関数形とも止まる", async () => {
  assert.match(await errB('s = "abc"; x = s.indexOf("b", 5);'), /indexOf の開始位置（5）が文字列の範囲（0〜2）を超えています/);
  assert.match(await errB('s = "abc"; x = s.indexOf("b", -1);'), /indexOf の開始位置（-1）が文字列の範囲（0〜2）を超えています/);
  assert.match(await errB('x = indexOf("abc", "b", 5);'), /indexOf の開始位置（5）が文字列の範囲（0〜2）を超えています/);
  assert.match(await errB('x = indexOf("abc", "b", -1);'), /indexOf の開始位置（-1）が文字列の範囲（0〜2）を超えています/);
  assert.match(await errB('x = indexOf("abc", "", 3);'), /indexOf の開始位置（3）が文字列の範囲（0〜2）を超えています/);
  // 空文字列では上限が −1 になり、明示した開始位置は常に範囲外
  assert.match(await errB('x = indexOf("", "", 0);'), /indexOf の開始位置（0）が文字列の範囲（0〜-1）を超えています/);
  // 範囲内は従来どおり
  assert.equal((await outsB('x = indexOf("abc", "", 2); print(x);'))[0], "2");
  assert.equal((await outsB('s = "abcabc"; x = s.indexOf("b", 2); print(x);'))[0], "4");
  assert.equal((await outsB('x = indexOf("abc", "b"); print(x);'))[0], "1");
});

test("CONV-R9 D-R9-3: 括弧なしの toLowerCase／toUpperCase／trim は値を持つ", async () => {
  assert.equal((await outsB('s = "ABC"; print(s.toLowerCase);'))[0], "abc");
  assert.equal((await outsB('s = "abc"; print(s.toUpperCase);'))[0], "ABC");
  assert.equal((await outsB('s = " abc "; print(s.trim);'))[0], "abc");
  assert.equal((await outsB('sa = split(" AB ,x", ","); print(sa[0].trim);'))[0], "AB");
  // 括弧なしメソッドの連結も実 ImageJ には無い（メソッドは1つだけ）
  assert.match(await errB('sa = split(" AB ,x", ","); print(sa[0].trim.toLowerCase);'), /直接メソッドや .length は使えません/);
  // 括弧ありは従来どおり
  assert.equal((await outsB('s = "ABC"; print(s.toLowerCase());'))[0], "abc");
});

test("CONV-R9 D-R9-4: 数値レシーバのメソッドは真の原因で止まる", async () => {
  assert.match(await errB('x = 5; print(x.length());'), /数値にメソッドは使えません/);
  assert.match(await errB('x = 123; print(x.startsWith("1"));'), /数値にメソッドは使えません/);
  assert.match(await errB('a = newArray(1, 2); print(a[0].length);'), /\.length は配列か文字列にだけ使えます/);
  // 文字列変数・文字列要素は従来どおり
  assert.equal((await outsB('s = "123"; print(s.startsWith("1"));'))[0], "true");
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

test("CONV-R9 D-R9-5: Table.save の形式（スペース先頭セル／CSV／見出しなし／行番号設定）", async () => {
  const save = async (body, path) => (await outsA(`Table.create("T"); ${body} Table.save("${path}"); s = File.openAsString("${path}"); print(s);`))[0];
  // タブ形式: 見出し行の先頭セルは半角スペース
  assert.equal(await save('Table.set("Label", 0, "L"); Table.set("A", 0, 3);', "out.txt"), " \tLabel\tA\n1\tL\t3\n");
  // CSV: カンマ区切り。カンマを含む値と空の値は引用符、Label のカンマは「;」
  assert.equal(await save('Table.set("Label", 0, "a,b"); Table.set("A", 0, 3); Table.set("B", 0, "");', "out.csv"), " ,Label,A,B\n1,a;b,3,\"\"\n");
  // 見出しなし保存もテキストとして書き出される（Label は Table.set が
  // 現在の画像タイトルで自動補完するアプリのモデルどおり明示して固定する）
  assert.equal(await save('Table.set("Label", 0, "r1"); Table.set("A", 0, 3); Table.set("Label", 1, "r2"); Table.set("A", 1, 4); Table.saveColumnHeader(false);', "nh.txt"), "1\tr1\t3\n2\tr2\t4\n");
  // 行番号を出さない／0始まり
  assert.equal(await save('Table.set("Label", 0, "L"); Table.set("A", 0, 3); Table.showRowNumbers(false);', "nr.txt"), "Label\tA\nL\t3\n");
  assert.equal(await save('Table.set("Label", 0, "L"); Table.set("A", 0, 3); Table.set("Label", 1, "M"); Table.set("A", 1, 4); Table.showRowIndexes(true);', "ri.txt"), " \tLabel\tA\n0\tL\t3\n1\tM\t4\n");
});

test("CONV-R9 D-R9-5: Table.open の読み戻し（CSV往復／全数値1行目／スペース見出し）", async () => {
  // CSV の往復: 引用されたカンマ値と空値が戻る
  const rt = await outsA('Table.create("T"); Table.set("Label", 0, "a,b"); Table.set("A", 0, 3); Table.set("B", 0, ""); Table.save("r.csv"); Table.open("r.csv"); print(Table.size); print(Table.getString("Label", 0)); print(Table.get("A", 0)); print(Table.getString("B", 0));');
  assert.deepEqual(rt, ["1", "a;b", "3", ""]);
  // 見出しのない全数値ファイルは1行目からデータ（見出しは C1..Cn）
  const hd = await outsA('File.saveString("3\\t4\\n5\\t6", "h.txt"); Table.open("h.txt"); print(Table.size); print(Table.get("C1", 0)); print(Table.get("C2", 1));');
  assert.deepEqual(hd, ["2", "3", "6"]);
  // 半角スペース先頭の見出し行は行番号列として読み飛ばす
  const sp = await outsA('File.saveString(" \\tA\\tB\\n1\\t7\\t8\\n2\\t9\\t10", "h2.txt"); Table.open("h2.txt"); print(Table.size); print(Table.get("A", 1));');
  assert.deepEqual(sp, ["2", "9"]);
  // 引用符つき CSV を直接開く
  const q = await outsA('File.saveString(" ,Label,A\\n1,\\"x,y\\",3", "c.csv"); Table.open("c.csv"); print(Table.getString("Label", 0)); print(Table.get("A", 0));');
  assert.deepEqual(q, ["x,y", "3"]);
  // 見出しなし保存→読み戻し: 1行目に非数値（Label）が混ざる場合は実
  // ImageJ でも見出し行と解釈される（全数値のときだけデータになる）
  const nh = await outsA('Table.create("T"); Table.set("Label", 0, "r1"); Table.set("A", 0, 3); Table.set("Label", 1, "r2"); Table.set("A", 1, 4); Table.saveColumnHeader(false); Table.save("nh.txt"); Table.open("nh.txt"); print(Table.size); print(Table.get("3", 0));');
  assert.deepEqual(nh, ["1", "4"]);
});

test("CONV-R9 D-R9-7: setFont(\"user\") は公式の1引数形式として受理される", async () => {
  assert.equal((await outsA('setFont("user"); print("done");'))[0], "done");
  // フォントサイズは環境設定のため未確定値になる
  assert.equal((await outsA('setFont("user"); print(getValue("font.size"));'))[0], "（実行時に決まる値）");
  // 通常形式は従来どおり記録され、サイズが読み戻せる
  assert.equal((await outsA('setFont("SansSerif", 14); print(getValue("font.size"));'))[0], "14");
});

test("CONV-R9 D-R9-6: File.openAsRawString は個数を指定すれば .txt でも先頭バイトだけを返す", async () => {
  assert.equal((await outsA('File.saveString("abcdef", "r.txt"); print(File.openAsRawString("r.txt", 3));'))[0], "abc");
  assert.equal((await outsA('File.saveString("abcdef", "r.txt"); print(File.openAsRawString("r.txt"));'))[0], "abcdef");
  assert.equal((await outsA('File.saveString("abcdef", "r.dat"); print(File.openAsRawString("r.dat", 3));'))[0], "abc");
  // バイト単位（UTF-8）: 「あ」は3バイトなので2バイトでは途中で切れる
  const jp = await outsA('File.saveString("あい", "j.txt"); print(File.openAsRawString("j.txt", 3));');
  assert.equal(jp[0].length, 3);
});
