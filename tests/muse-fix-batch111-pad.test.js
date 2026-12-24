import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// 修正バッチ111・pad班（PAD-CMP-01）: Power Automate Desktop の If／
// Else if 条件経路で、数値様テキストが Number 化されてから型ガードに
// 通されていたため、テキスト×数値の順序比較・等価比較が黙って true
// になっていた欠陥の回帰テスト。
// 一次規則: Microsoft Learn「Using conditionals」— 異なる型同士の
// 比較は常に false。統括裁定により、順序比較は既存 R7-231（異なる型
// はエラー停止）を変更せず、等価比較は =／== も <>／!= も false。
// 共有コア uiCondition の Number 化は PAD 呼び出しでのみ
// noNumericCoerce で無効化し、UI.Vision の挙動は変えない（末尾で固定）。

const pa = getDefinition("powerautomate");
const paRun = async (actions, model) =>
  pa.simulate(
    JSON.stringify({ name: "f", actions }),
    model ?? structuredClone(pa.model.defaults),
  );
const paErr = async (actions, model) => {
  const r = await paRun(actions, model);
  return (r.error ?? r.paths?.[0]?.error)?.message;
};
// If〜Else〜End の出力一覧（false は Else 側 "ELSE" で積極的に観測する）。
const branch = async (actions) => {
  const r = await paRun(actions);
  assert.ok(!r.error, JSON.stringify(r.error));
  for (const p of r.paths) assert.ok(!p.error, JSON.stringify(p.error));
  return r.paths.flatMap((p) => p.outputs.map((o) => o.text));
};
const S = (target, value) => ({ action: "Set variable", target, value });
const D = (value) => ({ action: "Display message", value });
const IFE = (cond) => [
  { action: "If", condition: cond },
  D("T"),
  { action: "Else" },
  D("ELSE"),
  { action: "End" },
];
// Else if 表面: 第1条件は同型同士の false（%A% = 'zzz'）にし、
// 測定対象の条件を Else if に置く。
const ELIF = (cond) => [
  { action: "If", condition: "%A% = 'zzz'" },
  D("FIRST"),
  { action: "Else if", condition: cond },
  D("T"),
  { action: "Else" },
  D("ELSE"),
  { action: "End" },
];
const ORDER_ERR = /異なる型同士の順序比較はできません（文字列 と 数値）/;

/* ---------- 数値様テキスト × 数値（If） ---------- */

const NUMERIC_LIKE = [
  ["10", 9, 10],
  ["007", 6, 7],
  ["1e3", 999, 1000],
  ["-4", 0, -4],
  ["3.5", 3, 3.5],
];

test("PAD-CMP-01 numeric-like text x number ordering stops with R7-231 (If)", async () => {
  for (const [txt, lit] of NUMERIC_LIKE) {
    for (const op of [">", "<", ">=", "<="]) {
      assert.match(
        await paErr([S("A", txt), ...IFE(`%A% ${op} ${lit}`)]),
        ORDER_ERR,
        `${txt} ${op} ${lit}`,
      );
    }
  }
});

test("PAD-CMP-01 numeric-like text x number equality is always false (If)", async () => {
  for (const [txt, , eqLit] of NUMERIC_LIKE) {
    for (const op of ["=", "==", "<>", "!="]) {
      assert.deepEqual(
        await branch([S("A", txt), ...IFE(`%A% ${op} ${eqLit}`)]),
        ["ELSE"],
        `${txt} ${op} ${eqLit}`,
      );
    }
  }
});

test("PAD-CMP-01 numeric-like text x number is also fixed on Else if", async () => {
  for (const [txt, lit, eqLit] of NUMERIC_LIKE) {
    assert.match(
      await paErr([S("A", txt), ...ELIF(`%A% > ${lit}`)]),
      ORDER_ERR,
      `${txt} > ${lit} (Else if)`,
    );
    assert.deepEqual(
      await branch([S("A", txt), ...ELIF(`%A% = ${eqLit}`)]),
      ["ELSE"],
      `${txt} = ${eqLit} (Else if)`,
    );
    assert.deepEqual(
      await branch([S("A", txt), ...ELIF(`%A% <> ${eqLit}`)]),
      ["ELSE"],
      `${txt} <> ${eqLit} (Else if)`,
    );
  }
});

test("PAD-CMP-01 adjud probe shapes: \"1e3\" > 999 and \"007\" > 6 no longer true", async () => {
  assert.match(await paErr([S("A", "1e3"), ...IFE("%A% > 999")]), ORDER_ERR);
  assert.match(await paErr([S("A", "007"), ...IFE("%A% > 6")]), ORDER_ERR);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("%A% = 7")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("%A% <> 7")]), ["ELSE"]);
});

/* ---------- 非数値テキスト ---------- */

test("PAD-CMP-01 non-numeric text keeps ordering error and gains equality guard", async () => {
  for (const op of [">", "<", ">=", "<="])
    assert.match(await paErr([S("A", "abc"), ...IFE(`%A% ${op} 9`)]), ORDER_ERR);
  // <> は従来 JS の緩い != で true になっていた。Learn 規則どおり false。
  assert.deepEqual(await branch([S("A", "abc"), ...IFE("%A% = 7")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "abc"), ...IFE("%A% <> 7")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "abc"), ...IFE("%A% != 7")]), ["ELSE"]);
});

/* ---------- 同型同士は不変 ---------- */

test("PAD-CMP-01 same-type comparisons are unchanged", async () => {
  // テキスト×テキスト: 辞書順（"10" < "9"）が復活する。従来は Number 化
  // された側だけ数値になり、順序比較がエラーになっていた。
  assert.deepEqual(await branch([S("A", "10"), ...IFE("%A% < '9'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "10"), ...IFE("%A% > '9'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "10"), ...IFE("%A% = '10'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "10"), ...IFE("%A% <> '9'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "abc"), ...IFE("%A% > 'a'")]), ["T"]);
  // 数値×数値: 正当な true は保持する。
  assert.deepEqual(await branch([S("B", 10), ...IFE("%B% > 9")]), ["T"]);
  assert.deepEqual(await branch([S("B", 10), ...IFE("%B% < 9")]), ["ELSE"]);
  assert.deepEqual(await branch([S("B", 10), ...IFE("%B% >= 10")]), ["T"]);
  assert.deepEqual(await branch([S("B", 10), ...IFE("%B% = 10")]), ["T"]);
  assert.deepEqual(await branch([S("B", 10), ...IFE("%B% <> 10")]), ["ELSE"]);
  assert.deepEqual(await branch([S("B", 10), ...IFE("%B% <> 9")]), ["T"]);
  // 真偽値×真偽値。
  assert.deepEqual(await branch([S("F", true), ...IFE("%F% = True")]), ["T"]);
  assert.deepEqual(await branch([S("F", true), ...IFE("%F% <> False")]), ["T"]);
  assert.deepEqual(await branch([S("F", false), ...IFE("%F% = False")]), ["T"]);
  // 真偽値×数値（異なる型）は = も <> も false。
  assert.deepEqual(await branch([S("F", true), ...IFE("%F% = 1")]), ["ELSE"]);
  assert.deepEqual(await branch([S("F", true), ...IFE("%F% <> 1")]), ["ELSE"]);
  // 逆向き（リテラルが左）でも同じガードが効く。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("7 = %A%")]), ["ELSE"]);
  assert.match(await paErr([S("A", "7"), ...IFE("6 < %A%")]), /異なる型同士の順序比較はできません（数値 と 文字列）/);
  assert.deepEqual(await branch([S("B", 9), ...IFE("9 = %B%")]), ["T"]);
});

/* ---------- 引用形（asString 経路） ---------- */

test("PAD-CMP-01 quoted forms keep string semantics", async () => {
  // '${A}' 引用形は uiCondition の asString 経路で文字列のまま渡る。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'${A}' = '7'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'${A}' > '6'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'${A}' > '8'")]), ["ELSE"]);
  // RG-1545（修正バッチ113で裁定・是正）: 引用形 '%A%' は変数値でも
  // 一時識別子でもなく、リテラル文字列 "%A%" として評価する
  // （Microsoft Learn の Hardcoded values 規則）。"%A%" > '6' は
  // '%'（U+0025）< '6' のため不成立。バッチ111 時点の本ピンは欠陥
  // 挙動の固定だったため、113 の裁定に合わせて書き換えた。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' > '6'")]), ["ELSE"]);
  // 引用した文字列と数値の等価比較も型ガードで false。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' = 7")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' <> 7")]), ["ELSE"]);
});

/* ---------- UNK オペランドは未確定のまま ---------- */

test("PAD-CMP-01 unknown operands stay unknown (both branches, no error)", async () => {
  const UNKPRE = [{ action: "Display input dialog", target: "U", value: "q" }];
  for (const cond of ["%U% > 6", "%U% = 7", "%U% <> 7"]) {
    const outs = await branch([...UNKPRE, ...IFE(cond)]);
    assert.deepEqual([...outs].sort(), ["ELSE", "T"], cond);
  }
  // Else if 表面でも未確定のまま両分岐が残る。
  const outs = await branch([...UNKPRE, S("A", "x"), ...ELIF("%U% = 7")]);
  assert.deepEqual([...outs].sort(), ["ELSE", "T"]);
});

/* ---------- Loop condition（conditionAST 経路）も等価ガードが効く ---------- */

test("PAD-CMP-01 Loop condition equality uses the same type guard", async () => {
  const loop = (cond) => [
    S("A", "10"),
    { action: "Loop condition", condition: cond },
    D("in"),
    { action: "End" },
  ];
  // 従来は緩い等価で条件が成立し続け、打ち切りまで回っていた。
  const r = await paRun(loop("%A% = 10"));
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.deepEqual(r.paths.flatMap((p) => p.outputs.map((o) => o.text)), []);
  // 順序比較は従来どおり R7-231 で停止する。
  assert.match(await paErr(loop("%A% > 9")), ORDER_ERR);
});

/* ---------- UI.Vision は不変（noNumericCoerce を渡さない） ---------- */

test("PAD-CMP-01 UI.Vision condition coercion is unchanged", async () => {
  const ui = getDefinition("uivision");
  const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
  const run = async (cmds) =>
    ui.simulate(
      JSON.stringify({ Name: "m", Commands: cmds }),
      structuredClone(ui.model.defaults),
    );
  const outs = async (cmds) => {
    const r = await run(cmds);
    assert.ok(!r.error, JSON.stringify(r.error));
    for (const p of r.paths) assert.ok(!p.error, JSON.stringify(p.error));
    return r.paths.flatMap((p) => p.outputs.map((o) => o.text));
  };
  const OPEN = cmd("open", "https://example.test/form");
  // UI.Vision では数値様文字列の Number 化は従来どおり効く。
  assert.deepEqual(
    await outs([OPEN, cmd("store", "10", "A"), cmd("if", "${A} > 9"), cmd("echo", "big"), cmd("else"), cmd("echo", "small"), cmd("end")]),
    ["big"],
  );
  assert.deepEqual(
    await outs([OPEN, cmd("store", "10", "A"), cmd("if", "${A} == 10"), cmd("echo", "eq"), cmd("else"), cmd("echo", "ne"), cmd("end")]),
    ["eq"],
  );
});
