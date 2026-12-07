// 収束判定ラウンド第7試行 横断レーン XSEM（型横断の意味論）回帰テスト。
// 角度 A-05（優先順位・結合）/ A-06（型×比較）/ A-07（条件位置）/
// A-08（短絡・評価順序）/ A-09（算術意味論）を全種類に新鮮に適用し、
// バッチ47〜49裁定群を別経路で保持確認したうえで、新規欠陥2件を固定する。
//
// 新規欠陥：
//  - XSEM-R8-1（JS／UI.Vision）: ?? と &&／|| の括弧なし混在を共有パーサが
//    無言で計算していた。実 JavaScript は早期 SyntaxError（Node v24.22.1
//    で全形を実測）。js 方言に限って、未括弧の混在を規則を名指して止める。
//    C#・AHK では混在が合法なため方言ゲートする（AHK の保持をあわせて固定）。
//  - XSEM-R8-2（Power Fx）: テキスト同士の順序比較だけが baseBinary の
//    コード単位順序に落ち、等価（fxEqual）と Sort の折り畳み比較と矛盾
//    していた（"a" = "A" が true なのに "a" <= "A" も "a" >= "A" も false）。
//    順序比較も toLowerCase 折り畳みに統一する。
//
// 一次証拠：
//  - JS: Node v24.22.1 の直接実行（混在形は全形 SyntaxError、括弧形は計算可）
//  - VBA: Microsoft Learn「Comparison operators」の3表（非Variant表／
//    混在表／両Variant表）を全セル照合。Variant 変数×数値リテラルは
//    「変換できれば数値比較、できなければ Type Mismatch」が正本であり、
//    両 Variant の場合のみ大小のカテゴリ規則（数値 < 文字列）が適用される。
//  - R: 実 R 4.3.3 の直接実行ミラー（NA の三値論理・if のエラー文言・
//    ドット名・ifelse のリスト強制）
//  - AHK: 公式ドキュメント v2（??= は存在しない、?? の左辺は変数、
//    Mod は被除数の符号）— バッチ49裁定の保持
//  - Power Fx: アプリ内モデル（fxEqual／Sort 比較子）との整合で裁定。
//    And/Or のエラー右辺に対する短絡と、WDL の and/or/if 厳密性は
//    Microsoft Learn に一次記述が無く未確認のため、現行挙動の記録として
//    ピン留めするに留める（裁定ではない）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function makeDef(id) {
  const d = getDefinition(id);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  const em = loaded?.engineModule;
  if (em && typeof em.applyAdvancedEngine === "function") {
    const hooked = em.applyAdvancedEngine(d, merged);
    if (hooked && hooked !== d) {
      if (typeof hooked.scan === "function") d.scan = hooked.scan;
      if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
    }
  }
  return d;
}
const dJS = await makeDef("javascript");
const dUV = await makeDef("uivision");
const dR = await makeDef("r");
const dVBA = await makeDef("vba");
const dIJ = await makeDef("imagej");
const dFX = await makeDef("powerapps");
const dWDL = getDefinition("powerautomatecloud");
const dAHK = getDefinition("autohotkey");
{
  const { applyAdvancedEngine } = await import("../js/types/autohotkey/advanced-engine.js");
  applyAdvancedEngine(dAHK);
}
const run = (d, code) => d.simulate(code, structuredClone(d.model.defaults));
const runAhk = (code) =>
  dAHK.simulate(code, structuredClone({ ...dAHK.model.defaults, event: null }));
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const varsOf = (r) => r.paths?.[0]?.vars || {};
const fxVal = async (expr) => {
  const r = await dFX.simulate(
    "Set(__r, " + expr + ")",
    structuredClone(dFX.model.defaults),
  );
  assert.equal(errOf(r), null, expr);
  return r.paths[0].model.variables.__r;
};
const wdlVal = async (expr) => {
  const r = await run(dWDL, expr);
  assert.equal(errOf(r), null, expr);
  return r.paths[0].vars["結果"];
};

// ---------- XSEM-R8-1: JS の ?? と &&／|| の混在は SyntaxError ----------
const MIX_MSG = "?? と &&／|| は括弧なしで混ぜて使えません";
test("XSEM-R8-1: ?? と論理演算子の未括弧混在は全形が名前指しで止まる", async () => {
  const shapes = [
    "console.log(1 ?? 2 || 3);",
    "console.log(1 ?? 2 && 3);",
    "console.log(1 || 2 ?? 3);",
    "console.log(1 && 2 ?? 3);",
    "let a = null; console.log(a ?? 5 || 6);",
    "console.log([null ?? 1 || 2]);",
    "console.log(true ? 1 : null ?? 2 || 3);",
    "console.log(null ?? 2 ?? 3 || 4);",
    "console.log(null ?? 2 || 3 ?? 4);",
    // 全体を括弧で包んでも混在そのものは合法化されない（実 JS でも SyntaxError）
    "console.log((null ?? 2 || 3));",
  ];
  for (const code of shapes) {
    const r = await run(dJS, code);
    assert.ok(errOf(r)?.includes(MIX_MSG), code + " -> " + errOf(r));
    assert.deepEqual(outOf(r), [], code);
  }
});

test("XSEM-R8-1: 括弧で囲んだ形と ?? 単独・連鎖は従来どおり計算される", async () => {
  const shapes = [
    ["console.log((1 ?? 2) || 3);", ["1"]],
    ["console.log(1 ?? (2 || 3));", ["1"]],
    ["console.log(null ?? null ?? 7);", ["7"]],
    ["console.log(null ?? (null || 7));", ["7"]],
    ["console.log((null ?? 1) || 2);", ["1"]],
    ["let x = 0; console.log(x ?? 9);", ["0"]],
    ["console.log(5 ?? 6);", ["5"]],
  ];
  for (const [code, expected] of shapes) {
    const r = await run(dJS, code);
    assert.equal(errOf(r), null, code);
    assert.deepEqual(outOf(r), expected, code);
  }
});

test("XSEM-R8-1: UI.Vision の storeEval も同じ共有パーサで混在を止める", async () => {
  const uiCode = (expr) =>
    JSON.stringify({
      Name: "t",
      Commands: [
        { Command: "open", Target: "https://example.test/form", Value: "" },
        { Command: "storeEval", Target: expr, Value: "v" },
      ],
    });
  const bad = await run(dUV, uiCode("1 ?? 2 || 3"));
  assert.ok(errOf(bad)?.includes(MIX_MSG), errOf(bad));
  const good = await run(dUV, uiCode("(1 ?? 2) || 3"));
  assert.equal(errOf(good), null);
  assert.equal(varsOf(good).v, 1);
  const plain = await run(dUV, uiCode("0 ?? 42"));
  assert.equal(varsOf(plain).v, 0);
});

test("XSEM-R8-1: AHK では ?? と || の混在は合法のままで影響を受けない", async () => {
  const r = await runAhk("r := unset ?? 2 || 3");
  assert.equal(errOf(r), null);
  assert.ok("r" in varsOf(r));
});

// ---------- XSEM-R8-2: Power Fx テキスト順序比較の折り畳み統一 ----------
test("XSEM-R8-2: テキスト順序比較は等価・Sort と同じ大小無区別で裁定される", async () => {
  const shapes = [
    ['"a" < "B"', true],
    ['"a" <= "A"', true],
    ['"A" >= "a"', true],
    ['"a" > "A"', false],
    ['"B" <= "a"', false],
    ['"abc" < "ABD"', true],
    ['"Z" < "a"', false],
    ['"10" < "9"', true], // 文字列比較（辞書順）のまま
    ["2 < 10", true], // 数値比較は不変
    ['"a" = "A"', true], // 等価は不変
  ];
  for (const [expr, expected] of shapes)
    assert.equal(await fxVal(expr), expected, expr);
});

test("XSEM-R8-2: 等価が真のペアでは <= と >= がともに真になる（三分律）", async () => {
  assert.equal(await fxVal('"a" = "A"'), true);
  assert.equal(await fxVal('"a" <= "A"'), true);
  assert.equal(await fxVal('"a" >= "A"'), true);
  assert.equal(await fxVal('"a" < "A"'), false);
  assert.equal(await fxVal('"a" > "A"'), false);
  // Sort の並びとも矛盾しない
  assert.equal(await fxVal('First(Sort(["Z", "a"], Value)).Value'), "a");
  assert.equal(await fxVal('"Z" < "a"'), false);
});

test("XSEM-R8-2: Blank の順序モデル（0 として扱う）は不変", async () => {
  assert.equal(await fxVal("Blank() < 1"), true);
  assert.equal(await fxVal("Blank() = 0"), false); // RG-645 の裁定どおり
  assert.equal(await fxVal("Blank() = Blank()"), true);
});

// ---------- バッチ47〜49裁定群の保持（別経路） ----------
test("保持: AHK ??= は実在しない演算子として名前指しで止まる（バッチ49裁定）", async () => {
  const r = await runAhk("x ??= 3");
  assert.ok(errOf(r)?.includes("??="), errOf(r));
  assert.ok(errOf(r)?.includes("代入演算子はありません"), errOf(r));
});

test("保持: AHK ?? の左辺は変数でなければならない", async () => {
  const r = await runAhk("r := 5 ?? 3");
  assert.ok(errOf(r)?.includes("?? の左辺は変数でなければなりません"), errOf(r));
});

test("保持: AHK Mod は被除数の符号、?? は空文字と 0 を保持する", async () => {
  assert.equal(varsOf(await runAhk("r := Mod(-7, 2)")).r, -1);
  assert.equal(varsOf(await runAhk("r := Mod(7, -2)")).r, 1);
  // AHK の浮動小数点値はアプリのモデルでは文字列として保持される
  assert.equal(String(varsOf(await runAhk("r := Mod(-7.5, 2)")).r), "-1.5");
  assert.equal(varsOf(await runAhk('x := ""\nr := x ?? 9')).r, "");
  assert.equal(varsOf(await runAhk("x := 0\nr := x ?? 9")).r, 0);
});

test("保持: R の NA 三値論理と if のエラー文言（実 R 4.3.3 ミラー済み）", async () => {
  assert.equal(varsOf(await run(dR, "r <- NA && FALSE")).r, false);
  assert.equal(varsOf(await run(dR, "r <- NA || TRUE")).r, true);
  assert.deepEqual(outOf(await run(dR, "print(NA && TRUE)")), ["NA"]);
  assert.equal(
    errOf(await run(dR, "if (NA) print(1)")),
    "missing value where TRUE/FALSE needed",
  );
  assert.equal(
    errOf(await run(dR, "if (NaN) print(1)")),
    "argument is not interpretable as logical",
  );
});

test("保持: R のドット名と ifelse のリスト強制（バッチ48是正）", async () => {
  assert.deepEqual(outOf(await run(dR, ".a <- 1\n..b <- 2\nprint(.a + ..b)")), ["c(3)"]);
  assert.deepEqual(outOf(await run(dR, "print(ifelse(list(0), 1, 2))")), ["c(2)"]);
});

test("保持: VBA 比較行列は Learn の3表どおり（両Variantのみカテゴリ規則）", async () => {
  // 両 Variant: 数値 < 文字列のカテゴリ規則（変換しない）
  const both = await run(
    dVBA,
    'Dim a As Variant, b As Variant\na = "5"\nb = 5\nDebug.Print a = b',
  );
  assert.deepEqual(outOf(both), ["False"]);
  // Variant × 非Variant数値: 変換できれば数値比較
  const mixed = await run(dVBA, 'Dim v As Variant\nv = "5"\nDebug.Print v = 5');
  assert.deepEqual(outOf(mixed), ["True"]);
  // 変換できない文字列 Variant × 数値: Type Mismatch
  const bad = await run(dVBA, 'Dim v As Variant\nv = "x"\nDebug.Print v = 1');
  assert.ok(errOf(bad)?.includes("型が一致しません"), errOf(bad));
  // IIf は両分岐を評価する
  const iif = await run(dVBA, "Debug.Print IIf(True, 1, 1/0)");
  assert.ok(errOf(iif)?.includes("0 で除算しました"), errOf(iif));
});

test("保持: ImageJ の &&／|| は非短絡（副作用が実行される）", async () => {
  const r = await run(
    dIJ,
    'function f() { print("F"); return 1; }\nx = false && f();\nprint(x);',
  );
  assert.equal(errOf(r), null);
  assert.deepEqual(outOf(r), ["F", "0"]);
});

test("保持: Power Fx の If の遅延と Mod の除数符号", async () => {
  assert.equal(await fxVal("If(1 < 0, 1/0, 42)"), 42);
  assert.equal(await fxVal("Mod(-5, 2)"), 1);
  assert.equal(await fxVal("Mod(5, -2)"), -1);
});

// WDL の and/or/if の厳密性は一次情報で決着できない（未確認）。
// 以下は裁定ではなく現行挙動の記録であり、一次情報が得られた時点で
// 再裁定するためのピン留めである。
test("記録（未確認）: WDL の and/or/if は現行モデルでは遅延評価される", async () => {
  assert.equal(await wdlVal("and(false, div(1,0))"), false);
  assert.equal(await wdlVal("or(true, div(1,0))"), true);
  assert.equal(await wdlVal("if(false, div(1,0), 42)"), 42);
  assert.equal(await wdlVal("equals(1,'1')"), true);
  assert.equal(await wdlVal("mod(-7,2)"), -1);
});
