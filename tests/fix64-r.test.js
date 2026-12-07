// 修正バッチ64・R レーン：第20試行監査 R 所見3件（R21-01〜03）
// R21-01（P2）：type.convert の list 入力が全形で c("[object Object]")
//   という捏造値（内部表現の漏出）を返していた。実 R 4.3.3 は list の
//   各要素を再帰的に変換する（実測：list('1','a')→list(1L,"a") 等）。
// R21-02（P3）：type.convert の matrix 入力が dim を黙って落として
//   いた。実 R 4.3.3 は変換不要の数値 matrix でも dim を保持する。
// R21-03（P3）：p.adjust の method 検証が match.arg の型検査順序を
//   欠き、NA を含む非文字型で文言が実 R と異なっていた（バッチ63の
//   type.convert numerals 是正と同一機構）。
// 期待値は全て実 R 4.3.3（~/workspace/r433）の実走で実測して固定した。
// 表示はアプリの値表示規約（スカラー要素はスカラーのまま、空ベクトル
// は c()、行列は matrix(c(...), nrow=, ncol=)）による。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  return d;
}
const dR = await makeDef("r");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const expectROut = async (code, expected) => {
  const r = await runR(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};
const expectRErr = async (code, message) => {
  const r = await runR(code);
  assert.equal(errOf(r), message, code);
};

const MUST_BE = "'arg' must be NULL or a character vector";
const SHOULD_BE_P =
  `'arg' should be one of "holm", "hochberg", "hommel", "bonferroni", "BH", "BY", "fdr", "none"`;
const LENGTH1 = "'arg' must be of length 1";

/* ---------- R21-01：list 入力は要素ごとに再帰変換される ---------- */

test("fix64-r R21-01: list の基本形は実 R どおり要素変換される", async () => {
  // 実 R 4.3.3 実測（証拠 R.md §1 の再現表）。
  await expectROut("print(type.convert(list('1', 'a'), as.is = TRUE))", [
    'list(1, "a")',
  ]);
  await expectROut("print(type.convert(list('1', '2'), as.is = TRUE))", [
    "list(1, 2)",
  ]);
  await expectROut("print(type.convert(list(1, 2), as.is = TRUE))", [
    "list(1, 2)",
  ]);
  await expectROut(
    "print(type.convert(list('TRUE', 'FALSE'), as.is = TRUE))",
    ["list(TRUE, FALSE)"],
  );
  await expectROut("print(type.convert(list('NA', '1'), as.is = TRUE))", [
    "list(NA, 1)",
  ]);
  await expectROut(
    "print(type.convert(list(c('1', '2'), 'a'), as.is = TRUE))",
    ['list(c(1, 2), "a")'],
  );
});

test("fix64-r R21-01: 空 list・NULL 要素・名前付き list", async () => {
  // 実 R：list()→list()、list(NULL)→list(logical(0))（アプリの空
  // ベクトル表示は c()）、名前は保持される。
  await expectROut("print(type.convert(list(), as.is = TRUE))", ["list()"]);
  await expectROut("print(type.convert(list(NULL), as.is = TRUE))", [
    "list(c())",
  ]);
  await expectROut(
    "print(type.convert(list(a = '1', b = 'a'), as.is = TRUE))",
    ['list(a = 1, b = "a")'],
  );
  await expectROut("print(type.convert(list(character(0)), as.is = TRUE))", [
    "list(c())",
  ]);
});

test("fix64-r R21-01: length・[[ ]]・束縛経由でも list として振る舞う", async () => {
  // 実 R：length は 2、[[1]] は 1L（従来はいずれも捏造値側だった）。
  await expectROut(
    "print(length(type.convert(list('1', 'a'), as.is = TRUE)))",
    ["2"],
  );
  await expectROut(
    "print(type.convert(list('1', 'a'), as.is = TRUE)[[1]])",
    ["1"],
  );
  await expectROut(
    "y <- type.convert(list('1', 'a'), as.is = TRUE)\nprint(y[[2]])",
    ['"a"'],
  );
  await expectROut(
    "print(typeof(type.convert(list('1', 'a'), as.is = TRUE)))",
    ['"list"'],
  );
});

test("fix64-r R21-01: 入れ子 list・数値要素・空白要素・df 要素", async () => {
  await expectROut("print(type.convert(list(list('1')), as.is = TRUE))", [
    "list(list(1))",
  ]);
  await expectROut("print(type.convert(list(1.5, 2.5), as.is = TRUE))", [
    "list(1.5, 2.5)",
  ]);
  await expectROut("print(type.convert(list('1.5', '2'), as.is = TRUE))", [
    "list(1.5, 2)",
  ]);
  await expectROut("print(type.convert(list(''), as.is = TRUE))", [
    "list(NA)",
  ]);
  await expectROut("print(type.convert(list(c('', '1')), as.is = TRUE))", [
    "list(c(NA, 1))",
  ]);
  // data.frame 要素は列変換される（data.frame 形の現行挙動と同一）。
  await expectROut(
    "print(type.convert(list(data.frame(x = c('1', '2'))), as.is = TRUE))",
    ["list(x: c(1, 2))"],
  );
  await expectROut(
    "print(type.convert(data.frame(x = c('1', '2')), as.is = TRUE))",
    ["x: c(1, 2)"],
  );
});

test("fix64-r R21-01: 要素変換でも変換オプションの意味論が維持される", async () => {
  // いずれも実 R 4.3.3 実測。dec／na.strings／tryLogical／numerals は
  // バッチ61〜63是正済みの意味論が要素側にも届くことの固定。
  await expectROut(
    "print(type.convert(list('1,5'), as.is = TRUE, dec = ','))",
    ["list(1.5)"],
  );
  await expectROut(
    "print(type.convert(list('x'), as.is = TRUE, na.strings = 'x'))",
    ["list(NA)"],
  );
  await expectROut(
    "print(type.convert(list('T'), as.is = TRUE, tryLogical = FALSE))",
    ['list("T")'],
  );
  await expectROut(
    "print(type.convert(list('9007199254740993'), as.is = TRUE, numerals = 'no.loss'))",
    ['list("9007199254740993")'],
  );
  // as.is = FALSE の文字要素は因子経路＝ベクトル形と同じ名指し停止
  // （実 R は factor を返すが値モデルでは表せない宣言済み限界）。
  await expectRErr(
    "print(type.convert(list('1', 'a'), as.is = FALSE))",
    "type.convert: as.is = FALSE では文字列が因子（factor）に変換されますが、因子は値モデルで表せないため未対応です",
  );
});

/* ---------- R21-02：matrix 入力は dim を保持する ---------- */

test("fix64-r R21-02: 文字 matrix は変換後も dim を保持する", async () => {
  // 実 R：structure(1:4, dim = c(2L, 2L))。
  await expectROut(
    "print(type.convert(matrix(c('1', '2', '3', '4'), nrow = 2), as.is = TRUE))",
    ["matrix(c(1, 2, 3, 4), nrow = 2, ncol = 2)"],
  );
  await expectROut(
    "print(dim(type.convert(matrix(c('1', '2', '3', '4'), nrow = 2), as.is = TRUE)))",
    ["c(2, 2)"],
  );
  await expectROut(
    "print(type.convert(matrix(c('NA', '1'), nrow = 1), as.is = TRUE))",
    ["matrix(c(NA, 1), nrow = 1, ncol = 2)"],
  );
});

test("fix64-r R21-02: 変換不要の数値 matrix でも dim が落ちない", async () => {
  // 実 R：type.convert(matrix(c(1.5, 2), nrow = 1)) は dim 保持のまま。
  await expectROut("print(type.convert(matrix(c(1.5, 2), nrow = 1)))", [
    "matrix(c(1.5, 2), nrow = 1, ncol = 2)",
  ]);
  await expectROut(
    "print(type.convert(matrix(c(1, 2, 3, 4), nrow = 2), as.is = TRUE))",
    ["matrix(c(1, 2, 3, 4), nrow = 2, ncol = 2)"],
  );
  // 束縛経由の添字・nrow も行列として振る舞う。
  await expectROut(
    "m <- type.convert(matrix(c('1', '2', '3', '4'), nrow = 2), as.is = TRUE)\nprint(m[2, 1])",
    ["2"],
  );
  // list 要素の matrix も dim を保持する（実 R 実測）。
  await expectROut(
    "print(type.convert(list(matrix(c('1', '2', '3', '4'), nrow = 2)), as.is = TRUE))",
    ["list(matrix(c(1, 2, 3, 4), nrow = 2, ncol = 2))"],
  );
});

/* ---------- R21-03：p.adjust の method 型検査順序 ---------- */

test("fix64-r R21-03: NA を含む非文字型は型検査の文言で停止する", async () => {
  // 実 R 4.3.3 実測：いずれも 'arg' must be NULL or a character vector
  // （従来は method = NA が should be one of、c(NA, NA) が length 1）。
  await expectRErr("print(p.adjust(c(0.01, 0.04), method = NA))", MUST_BE);
  await expectRErr(
    "print(p.adjust(c(0.01, 0.04), method = c(NA, NA)))",
    MUST_BE,
  );
});

test("fix64-r R21-03: 非文字型スカラー・ベクトルも型検査が先行する", async () => {
  // method = 1／TRUE は従来どおり型検査文言（対照）。c(1, 2) は従来
  // length 1 文言だったが、実 R は型検査文言（同一機構の是正範囲）。
  await expectRErr("print(p.adjust(c(0.01, 0.04), method = 1))", MUST_BE);
  await expectRErr("print(p.adjust(c(0.01, 0.04), method = TRUE))", MUST_BE);
  await expectRErr(
    "print(p.adjust(c(0.01, 0.04), method = c(1, 2)))",
    MUST_BE,
  );
  await expectRErr(
    "print(p.adjust(c(0.01, 0.04), method = list('holm')))",
    MUST_BE,
  );
});

test("fix64-r R21-03: 文字型側と正常系は従来どおり（対照）", async () => {
  // 文字ベクトル長さ2以上は length 1 文言（実 R と一致を維持）。
  await expectRErr(
    "print(p.adjust(c(0.01, 0.04), method = c('holm', 'BH')))",
    LENGTH1,
  );
  await expectRErr(
    "print(p.adjust(c(0.01, 0.04), method = c('holm', NA)))",
    LENGTH1,
  );
  // 文字型 NA・長さ0は選択肢照合の失敗（ctype マーカー方式）。
  await expectRErr(
    "print(p.adjust(c(0.01, 0.04), method = as.character(NA)))",
    SHOULD_BE_P,
  );
  await expectRErr(
    "print(p.adjust(c(0.01, 0.04), method = character(0)))",
    SHOULD_BE_P,
  );
  // 正常変換・NULL・既定は不変。
  await expectROut("print(p.adjust(c(0.01, 0.04), method = 'holm'))", [
    "c(0.02, 0.04)",
  ]);
  await expectROut("print(p.adjust(c(0.01, 0.04), method = NULL))", [
    "c(0.02, 0.04)",
  ]);
  await expectROut("print(p.adjust(c(0.01, 0.04)))", ["c(0.02, 0.04)"]);
});
