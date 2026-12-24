import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// 修正バッチ113・pad1545 班（RG-1545）: Power Automate Desktop の条件式で
// 引用形 '%A%' が、変数 A の文字列値でもリテラル文字列 "%A%" でもなく、
// 出現ごとに新規生成される未知原子として振る舞っていた欠陥の回帰テスト。
// 機構: If／Else if 経路では uiCondition が引用内の %A% を一時識別子
// __condition_N へ置換し、引用文字列そのものが識別子名に化けていた
// （出現ごとに N が変わるため自己比較でも一致しない）。Loop condition
// 経路では conditionAST が引用内も裸名へ置換し、'%A%' が文字列 "A" に
// 化けていた。
// 裁定（一次情報）: Microsoft Learn「Variable manipulation and the %
// notation」の Hardcoded values 節 — "Every value between the quote
// characters will be treated as a text value and not as a variable name."
// したがって '%A%' はリテラル文字列 "%A%" として評価する。A の値には
// 依存せず、A が存在しなくてもエラーにしない。
// https://learn.microsoft.com/en-us/power-automate/desktop-flows/variable-manipulation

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
const ELIF = (cond) => [
  { action: "If", condition: "%A% = 'zzz'" },
  D("FIRST"),
  { action: "Else if", condition: cond },
  D("T"),
  { action: "Else" },
  D("ELSE"),
  { action: "End" },
];
const LOOP = (cond) => [
  S("A", "7"),
  S("Count", 0),
  { action: "Loop condition", condition: cond },
  { action: "Increase variable", target: "Count", value: 1 },
  D("ITER"),
  { action: "End" },
  D("DONE"),
];

/* ---------- If: 引用形はリテラル文字列 "%A%"（全演算子×自己比較） ---------- */

test("RG-1545 quoted '%A%' is the literal string \"%A%\" for every operator (If)", async () => {
  const expected = {
    "=": "T",
    "==": "T",
    "<>": "ELSE",
    "!=": "ELSE",
    "<": "ELSE",
    "<=": "T",
    ">": "ELSE",
    ">=": "T",
  };
  for (const [op, exp] of Object.entries(expected))
    assert.deepEqual(
      await branch([S("A", "7"), ...IFE(`'%A%' ${op} '%A%'`)]),
      [exp],
      `'%A%' ${op} '%A%'`,
    );
});

test("RG-1545 quoted form compares as \"%A%\" against other literals (If)", async () => {
  // '%' は U+0025 で数字・英字より小さい。値 "7" としての読みでも
  // 従来の識別子化でも説明できない、リテラル読みだけが予測する結果。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' > '8'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' < '8'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' > '6'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' = '7'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' = '%A%'")]), ["T"]);
  // 別変数の引用形同士は名前文字列同士の辞書順・等価で判定する。
  assert.deepEqual(
    await branch([S("A", "7"), S("B", "9"), ...IFE("'%A%' = '%B%'")]),
    ["ELSE"],
  );
  assert.deepEqual(
    await branch([S("A", "7"), S("B", "9"), ...IFE("'%A%' < '%B%'")]),
    ["T"],
  );
  assert.deepEqual(
    await branch([S("A", "7"), S("B", "9"), ...IFE("'%B%' < '%A%'")]),
    ["ELSE"],
  );
  // 二重引用形も同じリテラル読み。
  assert.deepEqual(await branch([S("A", "7"), ...IFE('"%A%" = "%A%"')]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE('"%A%" > "8"')]), ["ELSE"]);
  // 裸の %A%（値 "7"）とは別物である。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("%A% = '%A%'")]), ["ELSE"]);
});

test("RG-1545 quoted form does not depend on the variable value or existence", async () => {
  // A の値を変えても引用形の結果は変わらない。
  assert.deepEqual(await branch([S("A", "zzz"), ...IFE("'%A%' = '%A%'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "zzz"), ...IFE("'%A%' = 'zzz'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "zzz"), ...IFE("'%A%' > '8'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", ""), ...IFE("'%A%' = ''")]), ["ELSE"]);
  // 数値の A でも引用形は文字列リテラルのまま。
  assert.deepEqual(await branch([S("A", 7), ...IFE("'%A%' = '%A%'")]), ["T"]);
  // 存在しない変数でも、引用内は変数名ではないためエラーにしない。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%ZZZ%' = 'x'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%ZZZ%' = '%ZZZ%'")]), ["T"]);
  // 引用内の大小はリテラルの一部として保持する（保存キーへ寄せない）。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' = '%a%'")]), ["ELSE"]);
  // 未確定の変数でも引用形は確定したリテラルとして判定する。
  assert.deepEqual(
    await branch([
      { action: "Display input dialog", target: "U", value: "q" },
      ...IFE("'%U%' = '%U%'"),
    ]),
    ["T"],
  );
});

test("RG-1545 quoted form inside larger literals and expressions (If)", async () => {
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'x%A%y' = 'x%A%y'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'x%A%y' = 'x7y'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'50% off' = '50% off'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A' = '%A'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("('%A%' = '%A%')")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' + '' = '%A%'")]), ["T"]);
});

test("RG-1545 quoted form vs number keeps PAD-CMP-01 type rules (If)", async () => {
  // 文字列リテラル × 数値は異なる型: 等価・不等価は false、
  // 順序比較は R7-231 で停止する（黙った真偽値を返さない）。
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' = 7")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'%A%' <> 7")]), ["ELSE"]);
  assert.match(
    await paErr([S("A", "7"), ...IFE("'%A%' > 7")]),
    /異なる型同士の順序比較はできません（文字列 と 数値）/,
  );
});

/* ---------- Else if 表面 ---------- */

test("RG-1545 quoted form is literal on the Else if surface too", async () => {
  assert.deepEqual(await branch([S("A", "7"), ...ELIF("'%A%' = '%A%'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...ELIF("'%A%' <> '%A%'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...ELIF("'%A%' < '%A%'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...ELIF("'%A%' > '8'")]), ["ELSE"]);
  assert.deepEqual(
    await branch([S("A", "7"), S("B", "9"), ...ELIF("'%A%' = '%B%'")]),
    ["ELSE"],
  );
});

/* ---------- Loop condition 表面（conditionAST 経路） ---------- */

test("RG-1545 quoted form is literal in Loop condition", async () => {
  // 従来は '%A%' > '8' が文字列 "A" との比較で true になり回り続けていた。
  assert.deepEqual(await branch(LOOP("'%A%' > '8'")), ["DONE"]);
  assert.deepEqual(await branch(LOOP("'%A%' = '%B%'")), ["DONE"]);
  // リテラル等価が真の間だけ、裸のカウンタ条件と組み合わせて回る。
  assert.deepEqual(await branch(LOOP("'%A%' = '%A%' && %Count% < 2")), [
    "ITER",
    "ITER",
    "DONE",
  ]);
  // 対照: 裸の %Count% 条件は従来どおり。
  assert.deepEqual(await branch(LOOP("%Count% < 2")), ["ITER", "ITER", "DONE"]);
});

/* ---------- 範囲外の対照（従来挙動の保持） ---------- */

test("RG-1545 bare and dollar-quoted forms are unchanged", async () => {
  assert.deepEqual(await branch([S("A", "7"), ...IFE("%A% = '7'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("%A% > '8'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("%A% > '6'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'${A}' = '7'")]), ["T"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'${A}' > '8'")]), ["ELSE"]);
  assert.deepEqual(await branch([S("A", "7"), ...IFE("'banana' > 'apple'")]), ["T"]);
  // 値表面（Display message）の引用形は従来どおり変数展開される。
  const r = await paRun([S("A", "7"), D("'%A%'")]);
  assert.deepEqual(
    r.paths.flatMap((p) => p.outputs.map((o) => o.text)),
    ["'7'"],
  );
});
