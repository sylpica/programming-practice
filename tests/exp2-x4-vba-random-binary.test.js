import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { referenceAdvanced, referenceOverrides } from "../js/types/vba/reference-advanced.js";

// 拡張フェーズ2・ブロック X4: VBA ランダムアクセス／バイナリファイル
// （Get／Put／Lock／Unlock、Open の Random／Binary モード）のテスト。
// 期待値は一次資料（Microsoft Learn の Get／Put／Lock／Unlock／Open／
// Seek／EOF／Loc／Input 各ページとエラー54／59／63／70 の各ページ、
// MS-VBAL 5.4.5.1／5.4.5.3／5.4.5.4／5.4.5.5／5.4.5.11／5.4.5.12／
// 6.1.2.5.1.3／6.1.2.5.1.4／6.1.2.5.1.8／6.1.2.5.1.10）から導いた。
// VBA は実ランタイム照合ができないため、証拠は一次資料のみである
// （報告書 docs/audit/EXP2-X4.md に明記）。
// モデルの前提: 実行開始時は空。位置・長さは文字数で数える
// （1文字＝1バイト）。数値の Variant は Double として保持する。
const vba = getDefinition("vba");
const run = async (code) => vba.simulate(code, structuredClone(vba.model.defaults));
const runBody = async (body) => run(`Sub Main()\n${body}\nEnd Sub`);
const outs = async (body) => {
  const r = await runBody(body);
  assert.ok(!r.error, `${body} -> top ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, body);
  assert.ok(!r.paths[0].error, `${body} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};
const errOf = async (body) => {
  const r = await runBody(body);
  if (r.error) return { top: r.error };
  const p = r.paths[0];
  assert.ok(p.error, `${body} は停止するはず`);
  return p.error;
};

/* ---------- Random モードの往復 ---------- */

test("X4: Random で型付きスカラーの往復（Integer／Long／Single／Double／Boolean）", async () => {
  const got = await outs(`
Dim i As Integer, l As Long, s As Single, d As Double, b As Boolean
i = -12345: l = 123456789: s = 1.5: d = 3.14159265358979: b = True
Open "d.bin" For Random As #1 Len = 8
Put #1, 1, i
Put #1, 2, l
Put #1, 3, s
Put #1, 4, d
Put #1, 5, b
i = 0: l = 0: s = 0: d = 0: b = False
Get #1, 1, i
Get #1, 2, l
Get #1, 3, s
Get #1, 4, d
Get #1, 5, b
Debug.Print i, l, s, d, b
Close #1`);
  assert.deepEqual(got, ["-12345, 123456789, 1.5, 3.14159265358979, True"]);
});

test("X4: Random で可変長文字列の往復（2バイト長＋本文、レコード長に収まる）", async () => {
  const got = await outs(`
Dim s As String
s = "hello"
Open "d.bin" For Random As #1 Len = 7
Put #1, 1, s
Debug.Print LOF(1)
s = ""
Get #1, 1, s
Debug.Print s
Close #1`);
  assert.deepEqual(got, ["7", "hello"]);
});

test("X4: Variant の往復（数値=Double形式／文字列／Boolean／Empty／Null／Error）", async () => {
  const got = await outs(`
Dim v As Variant
Open "d.bin" For Random As #1 Len = 16
v = 2.5: Put #1, 1, v
v = "abc": Put #1, 2, v
v = True: Put #1, 3, v
v = CVErr(2042): Put #1, 4, v
v = Null: Put #1, 5, v
v = Empty: Put #1, 6, v
Get #1, 1, v: Debug.Print v, VarType(v)
Get #1, 2, v: Debug.Print v
Get #1, 3, v: Debug.Print v
Get #1, 4, v: Debug.Print IsError(v)
Get #1, 5, v: Debug.Print IsNull(v)
Get #1, 6, v: Debug.Print IsEmpty(v)
Close #1`);
  assert.deepEqual(got, ["2.5, 5", "abc", "True", "True", "True", "True"]);
});

test("X4: リテラル・式の Put は式の型の形式で書く（42 は Integer の2バイト）", async () => {
  const got = await outs(`
Dim i As Integer
Open "d.bin" For Random As #1 Len = 2
Put #1, 1, 42
Debug.Print LOF(1)
Get #1, 1, i
Debug.Print i
Close #1`);
  assert.deepEqual(got, ["2", "42"]);
});

test("X4: レコード番号を省略すると現在位置で読み書きし、位置はレコード単位で進む", async () => {
  const got = await outs(`
Dim x As Long
Open "d.bin" For Random As #1 Len = 4
Put #1, , 10
Put #1, , 20
Seek #1, 1
Get #1, , x: Debug.Print x
Get #1, , x: Debug.Print x
Close #1`);
  assert.deepEqual(got, ["10", "20"]);
});

test("X4: 後のレコードを先に書くと間は 0 で埋まり、LOF はレコード境界まで伸びる", async () => {
  const got = await outs(`
Dim x As Long
Open "d.bin" For Random As #1 Len = 4
Put #1, 3, 333
Debug.Print LOF(1)
Get #1, 1, x: Debug.Print x
Get #1, 3, x: Debug.Print x
Close #1`);
  assert.deepEqual(got, ["12", "0", "333"]);
});

test("X4: 同じレコードへの上書きは書いた範囲だけを替え、残りは保持する", async () => {
  const got = await outs(`
Dim d As Double, i As Integer
Open "d.bin" For Random As #1 Len = 8
Put #1, 1, 1.5
Put #1, 1, CInt(7)
Debug.Print LOF(1)
Get #1, 1, i
Debug.Print i
Close #1`);
  assert.deepEqual(got, ["8", "7"]);
});

/* ---------- Binary モード ---------- */

test("X4: Binary では文字列に長さが付かず、Variant には型情報が付く", async () => {
  const got = await outs(`
Dim s As String, v As Variant
s = "hello": v = "xyz"
Open "d.bin" For Binary As #1
Put #1, , s
Debug.Print LOF(1)
Put #1, , v
Debug.Print LOF(1)
Close #1`);
  // 型付き文字列は本文5文字のみ。Variant 文字列はタグ2＋本文3で計10
  assert.deepEqual(got, ["5", "10"]);
});

test("X4: Binary の文字列 Get は変数の現在の文字数だけ読む", async () => {
  const got = await outs(`
Dim s As String
s = "hello world"
Open "d.bin" For Binary As #1
Put #1, , s
s = "     "
Get #1, 1, s
Debug.Print s
Debug.Print Loc(1)
Close #1`);
  assert.deepEqual(got, ["hello", "5"]);
});

test("X4: Binary のレコード番号はバイト位置（1始まり）", async () => {
  const got = await outs(`
Dim x As Long
Open "d.bin" For Binary As #1
Put #1, 5, CLng(9)
Debug.Print LOF(1), Loc(1)
Seek #1, 5
Get #1, , x
Debug.Print x
Close #1`);
  assert.deepEqual(got, ["8, 8", "9"]);
});

/* ---------- エラー番号 ---------- */

test("X4: レコード長を超える Put はエラー59（文字列は長さ2バイト込みで判定）", async () => {
  assert.equal((await errOf(`
Dim s As String
s = "abcde"
Open "d.bin" For Random As #1 Len = 6
Put #1, 1, s`)).code, 59);
  assert.equal((await errOf(`
Dim d As Double
Open "d.bin" For Random As #1 Len = 4
Put #1, 1, d`)).code, 59);
});

test("X4: レコード番号 0・負数はエラー63、Long を超えるとエラー6", async () => {
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Put #1, 0, 1`)).code, 63);
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Get #1, -2, x`)).code, 63);
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Put #1, 3000000000, x`)).code, 6);
});

test("X4: Get／Put はシーケンシャルファイルではエラー54、未オープンではエラー52", async () => {
  assert.equal((await errOf(`
Open "d.txt" For Output As #1
Put #1, 1, 3`)).code, 54);
  assert.equal((await errOf("Put #9, 1, x")).code, 52);
  assert.equal((await errOf("Get #9, 1, x")).code, 52);
});

test("X4: Print #／Write # は Random／Binary ではエラー54", async () => {
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Print #1, "x"`)).code, 54);
  assert.equal((await errOf(`
Open "d.bin" For Binary As #1
Write #1, "x"`)).code, 54);
});

test("X4: 読み取り専用ファイルへの Put はエラー70、Get は読める", async () => {
  const got = await outs(`
Dim x As Long
Open "d.bin" For Random As #1 Len = 4
Put #1, 1, 5
Close #1
SetAttr "d.bin", vbReadOnly
Open "d.bin" For Random As #1 Len = 4
Get #1, 1, x
Debug.Print x
Close #1`);
  assert.deepEqual(got, ["5"]);
  assert.equal((await errOf(`
Open "d.bin" For Random As #1 Len = 4
Put #1, 1, 5
Close #1
SetAttr "d.bin", vbReadOnly
Open "d.bin" For Random As #1 Len = 4
Put #1, 1, 5`)).code, 70);
});

test("X4: Open の Len は既定128、モード省略時は Random、範囲外はエラー", async () => {
  const got = await outs(`
Dim x As Long
Open "d.bin" As #1
Put #1, 2, x
Debug.Print LOF(1)
Close #1`);
  assert.deepEqual(got, ["256"]); // 2レコード × 既定128
  assert.equal((await errOf('Open "d.bin" For Random As #1 Len = 40000')).code, 6);
  assert.equal((await errOf('Open "d.bin" For Random As #1 Len = 0')).code, 59);
});

/* ---------- Seek／Loc／EOF との相互作用 ---------- */

test("X4: Seek 文は Random ではレコード番号、Loc／Seek 関数はモードで意味が変わる", async () => {
  const got = await outs(`
Dim x As Long
Open "d.bin" For Random As #1 Len = 4
Put #1, 3, 333
Seek #1, 3
Debug.Print Seek(1), Loc(1)
Get #1, , x
Debug.Print x, Loc(1), Seek(1)
Close #1`);
  assert.deepEqual(got, ["3, 2", "333, 3, 4"]);
});

test("X4: EOF は最後の Get が読み切れたかで決まる（末尾の完全なレコードでは False）", async () => {
  const got = await outs(`
Dim x As Long
Open "d.bin" For Random As #1 Len = 4
Put #1, 1, 111
Put #1, 2, 222
Seek #1, 1
Get #1, , x: Debug.Print x, EOF(1)
Get #1, , x: Debug.Print x, EOF(1)
Get #1, , x: Debug.Print x, EOF(1)
Close #1`);
  assert.deepEqual(got, ["111, False", "222, False", "0, True"]);
});

test("X4: Binary の EOF と部分読み（不足分は 0 で埋まる）", async () => {
  const got = await outs(`
Dim x As Long
Open "d.bin" For Binary As #1
Put #1, , CInt(7)
Seek #1, 1
Get #1, , x
Debug.Print x, EOF(1)
Close #1`);
  assert.deepEqual(got, ["7, True"]);
});

/* ---------- Lock／Unlock ---------- */

test("X4: Lock／Unlock の全体・範囲・省略形（To の開始省略）", async () => {
  const got = await outs(`
Open "d.bin" For Random As #1
Lock #1, 2 To 5
Unlock #1, 2 To 5
Lock #1, To 3
Unlock #1, 1 To 3
Lock #1, 7
Unlock #1, 7
Lock #1
Unlock #1
Close #1
Debug.Print "ok"`);
  assert.deepEqual(got, ["ok"]);
});

test("X4: 範囲なし Unlock は範囲ロックも含めてすべて解除する", async () => {
  // 全解除の後に同じ範囲を掛け直して範囲 Unlock できることで、
  // 範囲ロックが消えていることを確認する
  const got = await outs(`
Open "d.bin" For Random As #1
Lock #1, 2 To 4
Unlock #1
Lock #1, 2 To 4
Unlock #1, 2 To 4
Close #1
Debug.Print "ok"`);
  assert.deepEqual(got, ["ok"]);
  // 全解除の直後に同じ範囲を Unlock すると、対応するロックが無いため 70
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Lock #1, 2 To 4
Unlock #1
Unlock #1, 2 To 4`)).code, 70);
});

test("X4: 対応しない Unlock はエラー70、範囲の不正はエラー63", async () => {
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Unlock #1, 3`)).code, 70);
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Lock #1, 2 To 4
Unlock #1, 2 To 5`)).code, 70);
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Lock #1
Unlock #1, 1`)).code, 70); // 全体ロックに範囲 Unlock は対応しない
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Lock #1, 5 To 2`)).code, 63);
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Lock #1, 0`)).code, 63);
});

test("X4: シーケンシャルファイルの Lock は範囲を指定しても全体扱い、Close で全解除", async () => {
  const got = await outs(`
Open "d.txt" For Output As #1
Lock #1, 3 To 9
Unlock #1, 7
Close #1
Debug.Print "ok"`);
  assert.deepEqual(got, ["ok"]);
  assert.equal((await errOf(`
Open "d.bin" For Random As #1
Lock #1, 2 To 4
Close #1
Open "d.bin" For Random As #1
Unlock #1, 2 To 4`)).code, 70);
});

/* ---------- 配列 ---------- */

test("X4: 固定長配列の往復（Random ではディスクリプタなし）", async () => {
  const got = await outs(`
Dim a(1 To 3) As Integer
a(1) = 10: a(2) = 20: a(3) = 30
Open "d.bin" For Random As #1 Len = 6
Put #1, 1, a
Debug.Print LOF(1)
a(1) = 0: a(2) = 0: a(3) = 0
Get #1, 1, a
Debug.Print a(1), a(2), a(3)
Close #1`);
  assert.deepEqual(got, ["6", "10, 20, 30"]);
});

test("X4: 動的配列はディスクリプタで要素数と下限を復元する（Get→Put の中継も）", async () => {
  const got = await outs(`
Dim nd As Integer, cnt As Long, lo As Long, e1 As Long, e2 As Long
nd = 1: cnt = 2: lo = 5: e1 = 111: e2 = 222
Open "d.bin" For Binary As #1
Put #1, , nd
Put #1, , cnt
Put #1, , lo
Put #1, , e1
Put #1, , e2
Close #1
Dim a() As Long
Open "d.bin" For Random As #2 Len = 64
Get #2, 1, a
Debug.Print LBound(a), UBound(a), a(5), a(6)
Put #2, 2, a
Dim b() As Long
Get #2, 2, b
Debug.Print LBound(b), UBound(b), b(5), b(6)
Close #2`);
  assert.deepEqual(got, ["5, 6, 111, 222", "5, 6, 111, 222"]);
});

test("X4: Variant 配列（Array()）の往復と、配列要素への Get", async () => {
  const got = await outs(`
Dim v As Variant, w As Variant
v = Array(10, 20)
Open "d.bin" For Random As #1 Len = 64
Put #1, 1, v
w = Array(0, 0)
Get #1, 1, w
Debug.Print w(0), w(1)
Dim a(1 To 2) As Long
Put #1, 2, CLng(99)
Get #1, 2, a(2)
Debug.Print a(2)
Close #1`);
  assert.deepEqual(got, ["10, 20", "99"]);
});

test("X4: Binary で未割当の動的配列への Get はエラー9", async () => {
  assert.equal((await errOf(`
Dim a() As Long
Open "d.bin" For Binary As #1
Get #1, , a`)).code, 9);
});

test("X4: 未割当の動的配列の Put はエラー9（割り当ては Get のディスクリプタでのみ起こる）", async () => {
  assert.equal((await errOf(`
Dim a() As Long
Open "d.bin" For Random As #1 Len = 64
Put #1, 1, a`)).code, 9);
});

/* ---------- 周辺との相互作用 ---------- */

test("X4: Input #／Line Input #／Input 関数は Binary でも使え、Random ではエラー54", async () => {
  const got = await outs(`
Open "d.bin" For Binary As #1
Put #1, , "a,b"
Close #1
Dim s As String
Open "d.bin" For Binary As #1
Input #1, s
Debug.Print s
Seek #1, 1
Debug.Print Input(3, #1)
Close #1`);
  assert.deepEqual(got, ["a", "a,b"]);
  assert.equal((await errOf(`
Dim s As String
Open "d.bin" For Random As #1
Input #1, s`)).code, 54);
});

test("X4: FileAttr は Random=4／Binary=32 を返す（MS-VBAL の表）", async () => {
  const got = await outs(`
Open "a" For Random As #1
Open "b" For Binary As #2
Debug.Print FileAttr(1, 1), FileAttr(2, 1)
Close`);
  assert.deepEqual(got, ["4, 32"]);
});

test("X4: 未確定値の Put で内容は未確定になり、Get は未確定値を返す", async () => {
  const got = await outs(`
Open "d.bin" For Output As #1
Close #1
Dim v As Variant
v = FileDateTime("d.bin")
Open "d.bin" For Random As #1 Len = 16
Put #1, 1, v
Debug.Print LOF(1)
Dim x As Long
Get #1, 1, x
Debug.Print x
Close #1`);
  assert.ok(got[0].includes("実行時に決まる"), got[0]);
  assert.ok(got[1].includes("実行時に決まる"), got[1]);
});

test("X4: オブジェクト型の Put は名前を挙げて停止する", async () => {
  const e = await errOf(`
Dim r As Range
Open "d.bin" For Random As #1
Put #1, 1, r`);
  assert.ok(e.message.includes("Put"), e.message);
});

test("X4: 日本語文字列は文字数で長さを数える（1文字＝1バイトの前提）", async () => {
  const got = await outs(`
Dim s As String
s = "あいう"
Open "d.bin" For Random As #1 Len = 5
Put #1, 1, s
s = ""
Get #1, 1, s
Debug.Print s, LOF(1)
Close #1`);
  assert.deepEqual(got, ["あいう, 5"]);
});

test("X4: 対応化した4項目（Get／Put／Lock／Unlock）の example が完走する", async () => {
  const ALL = [...referenceAdvanced, ...referenceOverrides];
  for (const name of ["Get", "Put", "Lock", "Unlock"]) {
    const item = ALL.find((r) => r.name === name);
    assert.equal(item.status, "supported", name);
    const r = await runBody(item.example);
    assert.ok(!r.error && !r.paths[0].error, `${name}: ${item.example}`);
  }
});
