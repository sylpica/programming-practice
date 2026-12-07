import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// 拡張ブロック E11（EXP-E11）: VBA ファイル入出力（メモリ内ファイル
// モデル）のテスト。期待値は Microsoft Learn の一次資料（Open／Print #／
// Write #／Input #／Line Input #／Dir／Loc 等の各ページ）から導いた。
// 実 Excel は無いため、実機照合ではなく一次資料との照合である
// （報告書 docs/audit/EXP-E11-REST.md に明記）。
// モデルの前提: 実行開始時は空。位置・長さは文字数で数える。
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
const filesOf = async (body) => {
  const r = await runBody(body);
  assert.ok(!r.paths[0].error, `${body} -> ${JSON.stringify(r.paths[0].error)}`);
  const g = r.paths[0].groups.find((x) => x.title === "ファイルの内容");
  return g ? Object.fromEntries(g.entries) : {};
};

test("E11-VBA: Write # と Input # の往復（型ごとの形式）", async () => {
  const got = await outs(`
Dim a As String, b As Long, c As Boolean, d As Variant
Open "data.txt" For Output As #1
Write #1, "hello", 42, True, Null
Close #1
Open "data.txt" For Input As #1
Input #1, a, b, c, d
Close #1
Debug.Print a
Debug.Print b
Debug.Print c
Debug.Print IsNull(d)`);
  assert.deepEqual(got, ["hello", "42", "True", "True"]);
  const files = await filesOf(`
Open "data.txt" For Output As #1
Write #1, "hello", 42, True, Null
Close #1`);
  assert.equal(files["C:\\data.txt"], '"hello",42,#TRUE#,#NULL#\r\n');
});

test("E11-VBA: Print # の印刷ゾーン（14桁）と Spc／Tab", async () => {
  const files = await filesOf(`
Open "log.txt" For Output As #1
Print #1, "ab"; "cd", "ef"
Print #1, Spc(3); "x"; Tab(10); "y"
Close #1`);
  // "abcd" の後 "," で次のゾーン（15桁目=インデックス14）へ。
  // Tab(10) は10桁目（インデックス9）へ。
  assert.equal(files["C:\\log.txt"], "abcd          ef\r\n   x     y\r\n");
});

test("E11-VBA: Print # の行末セミコロンは改行しない。Line Input # で読み戻す", async () => {
  const got = await outs(`
Dim s As String
Open "a.txt" For Output As #1
Print #1, "ab";
Print #1, "cd"
Close #1
Open "a.txt" For Input As #1
Line Input #1, s
Close #1
Debug.Print s`);
  assert.deepEqual(got, ["abcd"]);
});

test("E11-VBA: EOF／LOF／Loc／Seek／Input 関数", async () => {
  const got = await outs(`
Dim t As String
Open "n.txt" For Output As #1
Print #1, "0123456789"
Close #1
Open "n.txt" For Input As #1
Debug.Print LOF(1)
Debug.Print EOF(1)
t = Input(4, #1)
Debug.Print t
Debug.Print Seek(1)
Debug.Print Loc(1)
Seek #1, 1
t = Input(2, #1)
Debug.Print t
Debug.Print EOF(1)
Close #1`);
  // LOF は "0123456789" + CRLF = 12。Loc は位置4÷128=0。
  assert.deepEqual(got, ["12", "False", "0123", "5", "0", "01", "False"]);
});

test("E11-VBA: EOF ループの定型（Do While Not EOF）", async () => {
  const got = await outs(`
Dim s As String, n As Long
Open "a.txt" For Output As #1
Print #1, "one"
Print #1, "two"
Close #1
Open "a.txt" For Input As #1
Do While Not EOF(1)
  Line Input #1, s
  n = n + 1
Loop
Close #1
Debug.Print n
Debug.Print s`);
  assert.deepEqual(got, ["2", "two"]);
});

test("E11-VBA: Append は末尾へ足し、Seek で位置を移して上書きできる。Output は開くと切り捨てる", async () => {
  const files = await filesOf(`
Open "a.txt" For Output As #1
Print #1, "abc"
Close #1
Open "a.txt" For Append As #1
Print #1, "def"
Seek #1, 2
Print #1, "Z";
Close #1`);
  assert.equal(files["C:\\a.txt"], "aZc\r\ndef\r\n");
  const files2 = await filesOf(`
Open "a.txt" For Output As #1
Print #1, "abc"
Close #1
Open "a.txt" For Output As #1
Close #1`);
  assert.equal(files2["C:\\a.txt"], "");
});

test("E11-VBA: Dir の列挙と属性フィルタ", async () => {
  const got = await outs(`
Dim f As String
MkDir "sub"
Open "b.txt" For Output As #1
Close #1
Open "a.txt" For Output As #1
Close #1
Open "sub\\c.txt" For Output As #1
Close #1
f = Dir("*.txt")
Do While f <> ""
  Debug.Print f
  f = Dir()
Loop
Debug.Print Dir("sub", vbDirectory)
Debug.Print Dir("a.txt")`);
  // ルート直下だけが対象で、並びは名前順
  assert.deepEqual(got, ["a.txt", "b.txt", "sub", "a.txt"]);
});

test("E11-VBA: フォルダ・属性・名前変更・削除の各文", async () => {
  const got = await outs(`
MkDir "work"
Open "work\\a.txt" For Output As #1
Close #1
Debug.Print GetAttr("work\\a.txt")
Debug.Print FileLen("work\\a.txt")
Name "work\\a.txt" As "work\\b.txt"
Debug.Print Dir("work\\*.txt")
FileCopy "work\\b.txt", "copy.txt"
Debug.Print FileLen("copy.txt")
SetAttr "work\\b.txt", vbReadOnly
Debug.Print GetAttr("work\\b.txt")
Debug.Print Dir("work\\*.txt")
Debug.Print Dir("work\\*.txt", vbReadOnly)
SetAttr "work\\b.txt", vbArchive
Kill "work\\*.txt"
Debug.Print Dir("work\\*.txt")
RmDir "work"
Debug.Print CurDir`);
  // SetAttr は指定した属性の組み合わせへ置き換える（vbReadOnly 単独→1）。
  // 読み取り専用ファイルは、属性を指定しない Dir では返らない（Learn の
  // 属性規則どおり）。
  assert.deepEqual(got, ["32", "0", "b.txt", "0", "1", "", "b.txt", "", "C:\\"]);
});

test("E11-VBA: FreeFile と CurDir／ChDir／ChDrive", async () => {
  const got = await outs(`
Dim n As Long
n = FreeFile
Debug.Print n
Open "f.txt" For Output As #n
Debug.Print FreeFile
Close #n
MkDir "sub"
ChDir "sub"
Debug.Print CurDir
Debug.Print CurDir("C")
ChDrive "D"
Debug.Print CurDir`);
  assert.deepEqual(got, ["1", "2", "C:\\sub", "C:\\sub", "D:\\"]);
});

test("E11-VBA: Input # の変換規則（数値変数に文字列→0、空フィールド→Empty）", async () => {
  const got = await outs(`
Dim n As Long, v As Variant, s As String
Open "c.txt" For Output As #1
Write #1, "abc", , "7"
Close #1
Open "c.txt" For Input As #1
Input #1, n, v, s
Close #1
Debug.Print n
Debug.Print IsEmpty(v)
Debug.Print s`);
  assert.deepEqual(got, ["0", "True", "7"]);
});

test("E11-VBA: Width # で行幅を設定すると折り返す", async () => {
  const files = await filesOf(`
Open "w.txt" For Output As #1
Width #1, 5
Print #1, "0123456789"
Close #1`);
  assert.equal(files["C:\\w.txt"], "01234\r\n56789\r\n");
});

test("E11-VBA: エラー番号（53／52／54／62／55）", async () => {
  assert.equal((await errOf('Open "nope.txt" For Input As #1')).code, 53);
  assert.equal((await errOf("Close #1")).code, 52);
  assert.equal((await errOf('Print #1, "x"')).code, 52);
  assert.equal((await errOf(`
Open "a.txt" For Output As #1
Input #1, x`)).code, 54);
  assert.equal((await errOf(`
Dim s As String
Open "a.txt" For Output As #1
Print #1, "x"
Close #1
Open "a.txt" For Input As #1
Line Input #1, s
Line Input #1, s`)).code, 62);
  assert.equal((await errOf(`
Open "a.txt" For Output As #1
Open "b.txt" For Output As #1`)).code, 55);
});

test("E11-VBA: Random／Binary と Get／Put／Lock は X4 で対応化された（旧ピンの置き換え）", async () => {
  // X4（拡張フェーズ2・報告書 docs/audit/EXP2-X4.md）で Random／Binary
  // モードと Get／Put／Lock／Unlock を実装したため、E11 時点の
  // 「名指しで停止する」ピンは実態に合わせて置き換える。開いていない
  // ファイル番号への Get／Lock は実 VBA どおりエラー52 になる。
  const got = await outs(`
Open "x.bin" For Random As #1
Close #1
Open "x.bin" For Binary As #1
Close #1
Debug.Print "ok"`);
  assert.deepEqual(got, ["ok"]);
  assert.equal((await errOf("Get #1, 1, x")).code, 52);
  assert.equal((await errOf("Lock #1")).code, 52);
});

test("E11-VBA: On Error Resume Next でファイルエラーを受け止める", async () => {
  const got = await outs(`
On Error Resume Next
Open "missing.txt" For Input As #1
Debug.Print Err.Number`);
  assert.deepEqual(got, ["53"]);
});

test("E11-VBA: Debug.Print の出力リスト（; 連結、, の従来表示、引数なし）", async () => {
  const got = await outs(`
Debug.Print "a"; "b"
Debug.Print "a", "b"
Debug.Print
Debug.Print Spc(2); "z"
Debug.Print "x"; Tab(5); "y"`);
  assert.deepEqual(got, ["ab", "a, b", "", "  z", "x   y"]);
});

test("E11-VBA: 日付リテラルは従来どおり名指しで停止する", async () => {
  const r = await runBody("x = #2026-01-01#");
  const e = r.error || r.paths[0]?.error;
  assert.ok(e && e.message.includes("日付リテラル"), JSON.stringify(e));
});
