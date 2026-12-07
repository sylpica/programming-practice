/* バッチ53 SMALL-REST（AutoHotkey／UI.Vision／擬似言語）の回帰テスト。
 *
 * 監査所見 SR-01〜SR-30 と未確認候補 UC-SR-01〜10 の裁定に基づく。
 * 物差しは一次情報：AutoHotkey v2 公式文書、UI.Vision 公式文書、
 * IPA 擬似言語公式仕様。棄却した候補（UC-SR-01 SubStr 開始位置0、
 * UC-SR-04 DateDiff の丸め）は現行挙動が公式どおりであることを
 * ピンする。保持した候補（UC-SR-06/08/09/10）は触らない。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { referenceAdvanced as ahkRefAdv } from "../js/types/autohotkey/reference-advanced.js";
import { referenceAdvanced as uiRefAdv } from "../js/types/uivision/reference-advanced.js";
import { templatesAdvanced } from "../js/types/uivision/templates-advanced.js";
import { pseudoDefinition as pseudo } from "../js/types/pseudo/index.js";

async function prep(id) {
  const d = getDefinition(id);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(d, loaded);
  d.__catalogReference = merged.reference;
  loaded.engineModule.applyAdvancedEngine(d, merged);
  return d;
}
const ahk = await prep("autohotkey");
const ui = await prep("uivision");

const runAhk = async (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const errOf = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const errMsg = async (code) => {
  const e = errOf(await runAhk(code));
  return e ? String(e.message ?? e) : null;
};
const valOf = async (code, name = "x") => {
  const r = await runAhk(code);
  assert.equal(errOf(r), null, JSON.stringify(errOf(r)));
  return r.paths[0].vars[name];
};

const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
const runUi = async (cmds, model) =>
  ui.simulate(
    JSON.stringify({ Name: "m", Commands: cmds }),
    model ?? structuredClone(ui.model.defaults),
  );
const uiErr = (r) => r.error?.message ?? r.paths?.[0]?.error?.message ?? null;
const OPEN = cmd("open", "https://example.test/form");

const runPseudo = (code, model) =>
  pseudo.simulate(code, model || { globals: {}, args: [] });

// ---------- SR-01 Float 内部表現の漏出 ----------
test("B53-SR01 AHK: Float にプロパティはない／オブジェクト扱いしない", async () => {
  assert.match(await errMsg("v := 1.5\nx := v.Length"), /プロパティがありません：Length/);
  assert.equal(await valOf("x := String(1.5)"), "1.5");
  assert.equal(await valOf("x := IsObject(1.5)"), 0);
  assert.equal(await valOf("x := Type(Sin(0))"), "Float");
  const caught = await runAhk("r := 0\ntry {\n  Throw 1.5\n} catch Float {\n  r := 1\n} catch Object {\n  r := 2\n}");
  assert.equal(caught.paths[0].vars.r, 1);
  const notCaught = await runAhk("r := 0\ntry {\n  Throw 1.5\n} catch Object {\n  r := 2\n}");
  assert.notEqual(errOf(notCaught), null);
  assert.equal(notCaught.paths[0].vars.r, 0);
});

// ---------- SR-02 v2 廃止／他方言演算子の漏出 ----------
test("B53-SR02 AHK: <> %/% %% %in% は名指しで止まる", async () => {
  assert.match(await errMsg("x := (1 <> 2)"), /<>/);
  assert.match(await errMsg("x := 5 %/% 2"), /%\/%/);
  assert.match(await errMsg("x := 5 %% 2"), /%%/);
  assert.match(await errMsg("x := 1 %in% 2"), /%in%/);
  assert.equal(await valOf("x := (1 != 2)"), 1);
  assert.equal(await valOf("x := Mod(5, 2)"), 1);
});

// ---------- SR-03 StrSplit 区切り省略 ----------
test("B53-SR03 AHK: StrSplit の区切り省略は1文字ずつ", async () => {
  assert.deepEqual(await valOf('x := StrSplit("abc")'), ["a", "b", "c"]);
  assert.deepEqual(await valOf('x := StrSplit("")'), []);
  assert.deepEqual(await valOf('x := StrSplit("a,b,c", ",")'), ["a", "b", "c"]);
});

// ---------- SR-04 StrReplace／RegExReplace の Limit 既定 ----------
test("B53-SR04 AHK: Limit 既定は無制限、0 は置換しない", async () => {
  assert.equal(await valOf('x := StrReplace("aaa", "a", "b")'), "bbb");
  assert.equal(await valOf('x := StrReplace("aaa", "a", "b",,, 0)'), "aaa");
  assert.equal(await valOf('x := StrReplace("aaa", "a", "b",,, 1)'), "baa");
  assert.equal(await valOf('x := RegExReplace("aaa", "a", "b")'), "bbb");
  assert.equal(await valOf('x := RegExReplace("aaa", "a", "b",, 0)'), "aaa");
});

// ---------- SR-05 HasBase は2引数 ----------
test("B53-SR05 AHK: HasBase(値, 基底) の2引数形", async () => {
  assert.equal(await valOf("x := HasBase({}, {})"), 0);
  assert.match(await errMsg("x := HasBase({})"), /HasBase/);
  const e = ahkRefAdv.find((r) => r.name === "HasBase");
  assert.equal(e.syntax, "HasBase(値, 基底オブジェクト)");
});

// ---------- SR-06 数学関数の戻り値の型 ----------
test("B53-SR06 AHK: Ceil/Floor は Integer、三角・対数・Sqrt は Float", async () => {
  assert.equal(await valOf("x := Ceil(1.2)"), 2);
  assert.equal(await valOf("x := Floor(1.8)"), 1);
  assert.equal(await valOf("x := Type(Ceil(1.2))"), "Integer");
  assert.equal(await valOf("x := Sqrt(9)"), "3.0");
  assert.equal(await valOf("x := Type(Sin(0))"), "Float");
  assert.equal(await valOf("x := Exp(0)"), "1.0");
});

// ---------- SR-07 HasMethod の引数個数検証 ----------
test("B53-SR07 AHK: HasMethod は ParamCount を検証する", async () => {
  assert.equal(await valOf('x := HasMethod([1], "Push")'), 1);
  assert.equal(await valOf('x := HasMethod([1], "Pop", 0)'), 1);
  assert.equal(await valOf('x := HasMethod([1], "Pop", 1)'), 0);
  assert.equal(await valOf("x := HasMethod({})"), 0);
  assert.equal(await valOf('x := HasMethod([1], "Nope")'), 0);
});

// ---------- SR-08 Map.Get と Map.Default ----------
test("B53-SR08 AHK: Map.Get は Default プロパティへ落ちる", async () => {
  assert.equal(await valOf('m := Map()\nm.Default := 9\nx := m.Get("zzz")'), 9);
  assert.equal(await valOf('m := Map("a", 1)\nx := m.Get("a")'), 1);
});

// ---------- SR-09 Map の own プロパティ数 ----------
test("B53-SR09 AHK: ObjOwnPropCount(Map) は利用者の own プロパティだけ", async () => {
  assert.equal(await valOf("x := ObjOwnPropCount(Map())"), 0);
  assert.equal(await valOf('x := ObjOwnPropCount(Map("a", 1))'), 0);
  assert.equal(await valOf('m := Map("a", 1)\nm.Extra := 5\nx := ObjOwnPropCount(m)'), 1);
});

// ---------- SR-10 WinClose の引数位置 ----------
test("B53-SR10 AHK: WinClose の第3引数は SecondsToWait で対象指定ではない", async () => {
  const bad = await runAhk('WinClose "メモ帳",, 0, "メモ帳"');
  assert.equal(errOf(bad)?.category, "TargetError");
  assert.equal(bad.paths[0].model.windows[0].exists, true);
  const ok = await runAhk('WinClose "メモ帳",, "メモ帳"');
  assert.equal(errOf(ok), null);
  assert.equal(ok.paths[0].model.windows[0].exists, false);
});

// ---------- SR-11/13 リファレンス本文の是正 ----------
test("B53-SR11/13 AHK: StrLower/StrUpper/Until/VerCompare のリファレンス", () => {
  const get = (n) => ahkRefAdv.find((r) => r.name === n);
  assert.equal(get("StrLower").syntax, "StrLower(文字列)");
  assert.equal(get("StrUpper").syntax, "StrUpper(文字列)");
  assert.match(get("StrTitle").description + get("StrTitle").caution, /StrTitle/);
  assert.equal(get("Until").syntax, "Loop ... Until 条件");
  assert.doesNotMatch(get("VerCompare").caution, /末尾の \* で/);
});

// ---------- SR-12 InStr 負の出現回数 ----------
test("B53-SR12 AHK: InStr の負 Occurrence は右から探す", async () => {
  assert.equal(await valOf('x := InStr("ababa", "a",,, -1)'), 5);
  assert.equal(await valOf('x := InStr("ababa", "a",,, -2)'), 3);
  assert.match(await errMsg('x := InStr("abc", "a",,, 0)'), /Occurrence/);
});

// ---------- SR-14 for の Map 列挙／.= の行内書き換え ----------
test("B53-SR14 AHK: for は Map を挿入順に列挙し、.= は行内でも働く", async () => {
  assert.equal(
    await valOf('m := Map("a", 1, "b", 2)\ns := ""\nfor k, v in m\n  s .= k . v', "s"),
    "a1b2",
  );
  assert.equal(await valOf('s := "a", s .= "b"', "s"), "ab");
});

// ---------- SR-15 scan の照合 ----------
test("B53-SR15 AHK: scan は文字列リテラル内の :: を拾わず、大文字小文字を吸収する", () => {
  assert.deepEqual(ahk.scan('x := StrLen("abc")'), ["StrLen"]);
  assert.deepEqual(ahk.scan('MsgBox "a::b"'), ["MsgBox"]);
  assert.ok(ahk.scan("::ty::thank you").includes("Hotstring"));
  assert.ok(ahk.scan('msgbox "hi"').includes("MsgBox"));
});

// ---------- SR-16 上限到達は truncated として立つ ----------
test("B53-SR16 AHK: ループ上限は理由つきで打ち切られる", async () => {
  const r = await runAhk("a := []\nLoop 150\n  a.Push(A_Index)\ns := 0\nfor v in a\n  s += v");
  assert.equal(r.truncated, true);
  assert.ok(r.reasons.some((t) => /ループの代表パス・回数上限/.test(t)));
});

// ---------- SR-17 単独 CR の行区切り ----------
test("B53-SR17 AHK: 単独の CR も行区切りとして扱う", async () => {
  assert.equal(await valOf("x := 1\ry := x + 2", "y"), 3);
});

// ---------- UC-SR-01 棄却ピン ----------
test("B53-UC01 AHK: SubStr の開始位置 0 は空文字（公式どおり・棄却）", async () => {
  assert.equal(await valOf('x := SubStr("abc", 0)'), "");
});

// ---------- UC-SR-02 Integer の小数文字列 ----------
test("B53-UC02 AHK: Integer(\"3.14\") は小数部を落として 3", async () => {
  assert.equal(await valOf('x := Integer("3.14")'), 3);
  assert.equal(await valOf('x := Integer("-3.9")'), -3);
  assert.match(await errMsg('x := Integer("abc")'), /整数に変換できません/);
});

// ---------- UC-SR-03 演算子優先順位 ----------
test("B53-UC03 AHK: 関係演算子は等価演算子より先に結ぶ（公式優先順位表）", async () => {
  assert.equal(await valOf("x := 0 = 1 < 0"), 1);
  assert.equal(await valOf("x := 2 < 3 = 1"), 1);
  assert.equal(await valOf("x := 1 || 0 and 0"), 1);
  assert.equal(await valOf("x := not 0 || 1"), 1);
});

// ---------- UC-SR-04 棄却ピン ----------
test("B53-UC04 AHK: DateDiff は負でも切り捨て（公式どおり・棄却）", async () => {
  assert.equal(await valOf('x := DateDiff("20250101000000", "20250102120000", "days")'), -2);
});

// ---------- UC-SR-05 InStr の ValueError 条件 ----------
test("B53-UC05 AHK: InStr は空 Needle と 0 の位置指定を ValueError にする", async () => {
  assert.match(await errMsg('x := InStr("abc", "")'), /Needle/);
  assert.match(await errMsg('x := InStr("abc", "a",, 0)'), /StartingPos/);
  assert.equal(await valOf('x := InStr("abc", "bc",, 2, -1)'), 0);
  assert.equal(await valOf('x := InStr("abc", "bc",, 2, 1)'), 2);
});

// ---------- UC-SR-07 OutputDebug の必須引数 ----------
test("B53-UC07 AHK: OutputDebug は Text 必須", async () => {
  assert.match(await errMsg("OutputDebug()"), /OutputDebug/);
  const r = await runAhk('OutputDebug "hello"');
  assert.equal(errOf(r), null);
});

// ---------- SR-18 CSV ラウンドトリップテンプレート ----------
test("B53-SR18 UI: ラウンドトリップは CSV の無い状態から始まる", async () => {
  const tpl = templatesAdvanced.find((t) => t.id === "ui-adv-csv-roundtrip");
  const r = await ui.simulate(tpl.code, structuredClone(ui.model.defaults));
  assert.equal(uiErr(r), null);
  assert.deepEqual(
    r.paths[0].outputs.map((o) => o.text),
    ["山田", "東京"],
  );
});

// ---------- SR-19 storeTitle の注意書き ----------
test("B53-SR19 UI: storeTitle に storeLocation の旧名という虚偽がない", () => {
  const e = uiRefAdv.find((r) => r.name === "storeTitle");
  assert.doesNotMatch(e.caution, /旧名はstoreLocation/);
  assert.match(e.caution, /storeLocation/);
});

// ---------- SR-20 storeScriptResult の保存先展開 ----------
test("B53-SR20 UI: storeEval の保存先は ${} 展開後の名前になる", async () => {
  const r = await runUi([
    OPEN,
    cmd("store", "v", "dest"),
    cmd("storeEval", "1 + 1", "${dest}"),
  ]);
  assert.equal(uiErr(r), null);
  assert.equal(r.paths[0].vars.v, 2);
  assert.equal(r.paths[0].vars["${dest}"], undefined);
});

// ---------- SR-21 return(式); の受理 ----------
test("B53-SR21 UI: return(1); 形式を受け付ける", async () => {
  const r = await runUi([OPEN, cmd("executeScript_Sandbox", "return(1);", "v")]);
  assert.equal(uiErr(r), null);
  assert.equal(r.paths[0].vars.v, 1);
  const r2 = await runUi([OPEN, cmd("storeEval", "return(2);", "v")]);
  assert.equal(uiErr(r2), null);
  assert.equal(r2.paths[0].vars.v, 2);
});

// ---------- SR-22 while の語彙検査 ----------
test("B53-SR22 UI: while の storedVars は未対応として名指しで止まる", async () => {
  const r = await runUi([OPEN, cmd("while", "storedVars.x == 1"), cmd("end")]);
  assert.match(uiErr(r) ?? "", /未対応：storedVars/);
});

// ---------- SR-23 select の値同期 ----------
test("B53-SR23 UI: 選択解除で storeValue が空になる", async () => {
  const r = await runUi([
    OPEN,
    cmd("select", "id=fruits", "label=バナナ"),
    cmd("storeValue", "id=fruits", "picked"),
    cmd("removeSelection", "id=fruits", "label=バナナ"),
    cmd("storeValue", "id=fruits", "after"),
  ]);
  assert.equal(uiErr(r), null);
  assert.equal(r.paths[0].vars.picked, "banana");
  assert.equal(r.paths[0].vars.after, "");
});

// ---------- SR-24 storeAttribute／editContent／verifyNOTEditable ----------
test("B53-SR24 UI: 属性・編集可否の公式整合", async () => {
  const r = await runUi([OPEN, cmd("storeAttribute", "id=item@text", "txt")]);
  assert.equal(uiErr(r), null);
  assert.equal(r.paths[0].vars.txt, "アイテム");
  const nf = await runUi([OPEN, cmd("storeAttribute", "id=name@value", "v")]);
  assert.equal(nf.paths[0].vars.v, "#LNF");
  const ed = await runUi([OPEN, cmd("editContent", "id=result", "新しい文")]);
  assert.notEqual(uiErr(ed), null);
  const ed2 = await runUi([OPEN, cmd("editContent", "id=editor", "新しい文")]);
  assert.equal(uiErr(ed2), null);
  const vn = await runUi([OPEN, cmd("verifyNOTEditable", "id=result")]);
  assert.equal(uiErr(vn), null);
  const e = uiRefAdv.find((x) => x.name === "storeAttribute");
  assert.match(e.example, /id=item@text/);
});

// ---------- SR-25 擬似：未知述語の同一性 ----------
test("B53-SR25 擬似: 同じ未定義述語は分岐間で連動する", () => {
  const r = runPseudo(`整数型: u ← unknownFn()
整数型: y ← 0
整数型: z ← 0
if (u が 未定義である)
  y ← 1
else
  y ← 2
endif
if (u が 未定義である)
  z ← 1
else
  z ← 2
endif`);
  assert.equal(r.error, undefined);
  assert.deepEqual(
    r.paths.map((p) => [p.vars.y, p.vars.z]),
    [
      [1, 1],
      [2, 2],
    ],
  );
});

test("B53-SR25 擬似: 同じ格納述語は分岐間で連動する", () => {
  const r = runPseudo(`整数型の配列: a ← {1, 2}
整数型: u ← unknownFn()
整数型: y ← 0
整数型: z ← 0
if (a の要素のいずれかに u が格納されている)
  y ← 1
else
  y ← 2
endif
if (a の要素のいずれかに u が格納されている)
  z ← 1
else
  z ← 2
endif`);
  assert.equal(r.error, undefined);
  assert.deepEqual(
    r.paths.map((p) => [p.vars.y, p.vars.z]),
    [
      [1, 1],
      [2, 2],
    ],
  );
});

// ---------- SR-26 擬似：列和の NaN ----------
test("B53-SR26 擬似: 列の和の ∞ と -∞ は定義できないとして止まる", () => {
  const r = runPseudo("実数型: q ← (aの列番号1の要素の和)", {
    globals: { a: [[Infinity], [-Infinity]] },
    args: [],
  });
  const e = r.error ?? r.paths?.[0]?.error;
  assert.ok(e);
  assert.match(e.message, /要素の和は定義されません/);
});

// ---------- SR-27 擬似：深い入れ子と失敗の形 ----------
test("B53-SR27 擬似: 式の入れ子が深すぎる場合は構文エラーで止まる", () => {
  const code = "整数型: x ← " + "(".repeat(1500) + "1" + ")".repeat(1500);
  const r = runPseudo(code);
  assert.ok(r.error);
  assert.match(r.error.message, /式の入れ子が深すぎます/);
  assert.equal(r.error.category, "構文エラー");
});

// ---------- SR-28 擬似：scan の単項演算子 ----------
test("B53-SR28 擬似: 単項マイナスの scan は not ではなく - を数える", () => {
  const names = pseudo.scan("整数型: a ← -1");
  assert.ok(names.includes("-"));
  assert.ok(!names.includes("not"));
});

// ---------- SR-29 擬似：for 制御変数名の検証 ----------
test("B53-SR29 擬似: for の制御変数に式は書けない", () => {
  const r = runPseudo("整数型: s ← 0\nfor (1+2 を 1 から 3 まで 1 ずつ増やす)\n  s ← s + 1\nendfor");
  assert.ok(r.error);
  assert.match(r.error.message, /制御変数名が解釈できません/);
});

// ---------- SR-30 擬似：実数性の再計算 ----------
test("B53-SR30 擬似: グローバル値の上書きと整数宣言ループ変数の実数性", () => {
  // 監査の再現形1：大域宣言された実数型 x（モデル値 7）は実数として割る。
  const g = runPseudo("大域: 実数型: x\n実数型: q ← x ÷ 2", {
    globals: { x: 7 },
    args: [],
  });
  assert.equal(g.error, undefined);
  assert.equal(g.paths[0].vars.q, 3.5);
  // 監査の再現形2：整数型宣言のループ変数は 1.0 境界でも整数除算。
  const loop = runPseudo(`整数型: i
実数型: q ← 0
for (i を 1.0 から 3.0 まで 1.0 ずつ増やす)
  q ← i ÷ 2
endfor`);
  assert.equal(loop.error, undefined);
  assert.equal(loop.paths[0].vars.q, 1);
});
