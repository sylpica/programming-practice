// B78-XSEM（修正バッチ78・XSEM レーン）
// XF3-XSEM-01（P2・是正）：List<string> の indexer セッターが型
// 不一致の値（int／double／char）を無言受理し、変換・切捨てした
// 値を格納していた（読み戻し "5"／"1"／"99"）。バッチ77で
// Dictionary セッターへ接続した検査と同水準の値型検査を、
// advancedIndexWrite の List 分岐へ展開した：値ノードの静的型
// から要素型への暗黙変換が無く定数式変換も成立しなければ停止
// する。帰属コードは実測どおり、明示変換のある数値系同士は
// CS0266、それ以外は CS0029、null→値型要素は CS0037。
// XF3-XSEM-02（P2・是正）：StringBuilder の Chars セッターが型
// 不一致の値を無言受理し文字コード化して格納していた
// （sb[0] = 120 → "xb"、sb[0] = "x" → "xb"）。Chars 分岐へ
// char 型への静的検査を接続した（数値系は CS0266、string／
// bool は CS0029）。
// GF3-G04-04（P3・是正）：Dictionary indexer の ++／--（前置・
// 後置）を代入文の右辺に置くと虚偽の CompileError（CS0029
// KeyValuePair→int）で停止していた。exprStaticType の index
// 分岐で elemTypeOfTypeText（列挙要素型 KeyValuePair）が
// Dictionary の値型分岐より先に返り値型分岐が到達不能だった
// ため、Dictionary 判定を前に置いた。
// 期待挙動は全件、実 Roslyn csc 8.0.428（csc.dll 直接、
// .NET 8.0 リファレンスパック）で実測・一致を確認した
// （List<string> への int／double／char／long／bool は全て
// CS0029、List<int> への double／long は CS0266・string は
// CS0029・null は CS0037、SB への int／double／long は
// CS0266・string／bool は CS0029、dict indexer の ++／-- の
// 代入右辺形は前置・後置とも受理し m／n の値も一致）。
// 保持対象（是正しない）：UC-XF3-XSEM-01（List<string> 要素へ
// の複合代入 lstr[0] += 5 の受理欠け）／UC-XF3-XSEM-02 系の
// 帰属コード差／バッチ77の保持候補3件。複合代入 dict[1] += 5
// は読み取り先行で到達不能であり保持裁定済み（F3 §3）のため
// 触れていない。
// G06FIX 追記（バッチ78 フィニッシャー）：G-06 検証で、本ファイル
// の List<byte> への 300 の期待値 CS0029 が実 csc の CS0031 と
// 不一致と検出されたため期待値を是正し、製品側も csConstFailCode
// で int 定数式の範囲外＝CS0031／long・uint・char 定数＝CS0266 に
// 出し分けた。あわせて静的型が解決できない定数式（単項符号付き
// リテラル）の素通りで List<char>／SB Chars への -1 が虚偽受理
// されていた点を、自然な型での判定で是正した。格子全体の回帰は
// tests/fix78-g06fix.test.js が担う。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
async function run(id, code) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  return d.simulate(code, model);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outsOf = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const okOut = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  assert.deepEqual(outsOf(r), expected, `${id}: ${code}`);
};
const ng = async (id, code, msgPart, category = "CompileError") => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
};

const CS = "csharp";
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n";
const PRE = HEAD + `
List<string> lstr = new List<string> { "a" };
List<int> li = new List<int> { 10, 20 };
List<long> ll = new List<long> { 10L };
StringBuilder sb = new StringBuilder("ab");
Dictionary<string, int> dd = new Dictionary<string, int> { { "n", 5 }, { "m", 0 } };
int iv = 7;
double dv = 1.5;
char cv = 'c';
long lv = 9L;
bool bv = true;
`;

// ---- XF3-XSEM-01：List セッターの値型不一致が止まる ----
test("XF3-XSEM-01: List<string> indexer セッターの値型不一致が CS0029 で止まる", async () => {
  await ng(CS, PRE + "lstr[0] = 5;", "CS0029");
  await ng(CS, PRE + "lstr[0] = 1.5;", "CS0029");
  await ng(CS, PRE + "lstr[0] = 'c';", "CS0029");
  await ng(CS, PRE + "lstr[0] = iv;", "CS0029");
  await ng(CS, PRE + "lstr[0] = dv;", "CS0029");
  await ng(CS, PRE + "lstr[0] = cv;", "CS0029");
  await ng(CS, PRE + "lstr[0] = lv;", "CS0029");
  await ng(CS, PRE + "lstr[0] = true;", "CS0029");
  await ng(CS, PRE + "lstr[0] = bv;", "CS0029");
  // 捏造値が格納されないこと（後続の読み戻しへ進まないこと）
  await ng(CS, PRE + "lstr[0] = 5; Console.WriteLine(lstr[0]);", "CS0029");
  await ng(CS, PRE + "lstr[0] = 1.5; Console.WriteLine(lstr[0]);", "CS0029");
});

test("XF3-XSEM-01 一般形: List<int> 等の値型不一致も実測コードで止まる", async () => {
  await ng(CS, PRE + "li[0] = 1.5;", "CS0266");
  await ng(CS, PRE + "li[0] = dv;", "CS0266");
  await ng(CS, PRE + "li[0] = lv;", "CS0266");
  await ng(CS, PRE + 'li[0] = "x";', "CS0029");
  await ng(CS, PRE + "li[0] = null;", "CS0037");
});

test("XF3-XSEM-01 対照: 正当な List セッター（暗黙変換・定数式変換）は壊さない", async () => {
  await okOut(CS, PRE + "li[0] = 5; Console.WriteLine(li[0]);", ["5"]);
  await okOut(CS, PRE + "li[0] = 'c'; Console.WriteLine(li[0]);", ["99"]);
  await okOut(CS, PRE + "li[0] = cv; Console.WriteLine(li[0]);", ["99"]);
  await okOut(CS, PRE + "li[0] = iv; Console.WriteLine(li[0]);", ["7"]);
  await okOut(CS, PRE + "ll[0] = 5; Console.WriteLine(ll[0]);", ["5"]);
  await okOut(CS, PRE + "ll[0] = iv; Console.WriteLine(ll[0]);", ["7"]);
  await okOut(CS, PRE + "List<byte> lb = new List<byte> { 1 }; lb[0] = 200; Console.WriteLine(lb[0]);", ["200"]);
  // G06FIX 是正（バッチ78 G-06 検証）：実 csc は CS0031（定数値
  // 300 を byte へ変換できない）。従来の CS0029 は誤期待値だった。
  await ng(CS, PRE + "List<byte> lb = new List<byte> { 1 }; lb[0] = 300;", "CS0031");
  await okOut(CS, PRE + "lstr[0] = null; Console.WriteLine(lstr[0] == null);", ["True"]);
  // 範囲外添字の従来帰属は不変
  const r = await run(CS, PRE + "li[5] = 1;");
  assert.ok(errOf(r), "範囲外が受理されてしまった");
  assert.equal(errOf(r).category, "ArgumentOutOfRangeException", `範囲外 => ${errOf(r).message}`);
});

// ---- XF3-XSEM-02：StringBuilder Chars セッターの値型不一致が止まる ----
test("XF3-XSEM-02: StringBuilder Chars セッターの値型不一致が実測コードで止まる", async () => {
  await ng(CS, PRE + "sb[0] = 120;", "CS0266");
  await ng(CS, PRE + "sb[0] = 65;", "CS0266");
  await ng(CS, PRE + "sb[0] = 1.5;", "CS0266");
  await ng(CS, PRE + "sb[0] = iv;", "CS0266");
  await ng(CS, PRE + "sb[0] = dv;", "CS0266");
  await ng(CS, PRE + "sb[0] = lv;", "CS0266");
  await ng(CS, PRE + 'sb[0] = "x";', "CS0029");
  await ng(CS, PRE + "sb[0] = true;", "CS0029");
  // 文字コード化した捏造文字が格納されないこと
  await ng(CS, PRE + "sb[0] = 120; Console.WriteLine(sb.ToString());", "CS0266");
});

test("XF3-XSEM-02 対照: 正当な Chars セッター（char・キャスト・複合代入）は壊さない", async () => {
  await okOut(CS, PRE + "sb[0] = 'x'; Console.WriteLine(sb.ToString());", ["xb"]);
  await okOut(CS, PRE + "sb[0] = cv; Console.WriteLine(sb.ToString());", ["cb"]);
  await okOut(CS, PRE + "sb[0] = (char)65; Console.WriteLine(sb.ToString());", ["Ab"]);
  // 複合代入はキャストバックで (char)('a' + 'x') = (char)217 = 'Ù'
  await okOut(CS, PRE + "sb[0] += 'x'; Console.WriteLine(sb.ToString());", ["Ùb"]);
});

// ---- GF3-G04-04：Dictionary indexer の ++／-- を代入文右辺に置ける ----
test("GF3-G04-04: Dictionary indexer の ++/--（前置・後置）が代入文の右辺で受理され値が一致する", async () => {
  await okOut(CS, PRE + 'dd["m"] = dd["n"]++; Console.WriteLine(dd["m"]); Console.WriteLine(dd["n"]);', ["5", "6"]);
  await okOut(CS, PRE + 'dd["m"] = ++dd["n"]; Console.WriteLine(dd["m"]); Console.WriteLine(dd["n"]);', ["6", "6"]);
  await okOut(CS, PRE + 'dd["m"] = dd["n"]--; Console.WriteLine(dd["m"]); Console.WriteLine(dd["n"]);', ["5", "4"]);
  await okOut(CS, PRE + 'dd["m"] = --dd["n"]; Console.WriteLine(dd["m"]); Console.WriteLine(dd["n"]);', ["4", "4"]);
  // 交錯形（List 代入先／List indexer 右辺）も不変に一致
  await okOut(CS, PRE + 'li[1] = dd["n"]++; Console.WriteLine(li[1]); Console.WriteLine(dd["n"]);', ["5", "6"]);
  await okOut(CS, PRE + 'dd["m"] = li[0]++; Console.WriteLine(dd["m"]); Console.WriteLine(li[0]);', ["10", "11"]);
});

test("GF3-G04-04 対照: 宣言初期化形・式文形と、Dictionary 値側の検査は不変", async () => {
  await okOut(CS, PRE + 'int m = dd["n"]++; Console.WriteLine(m); Console.WriteLine(dd["n"]);', ["5", "6"]);
  await okOut(CS, PRE + 'Console.WriteLine(dd["n"]++); Console.WriteLine(dd["n"]);', ["5", "6"]);
  await okOut(CS, PRE + 'dd["n"]++; Console.WriteLine(dd["n"]);', ["6"]);
  // バッチ77の Dictionary キー検査・値側 CS0029 は不変
  await ng(CS, PRE + "dd[1] = 5;", "CS1503");
  await ng(CS, PRE + 'dd["n"] = "x";', "CS0029");
});
