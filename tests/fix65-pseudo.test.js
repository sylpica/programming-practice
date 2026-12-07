// バッチ65（fix65-pseudo レーン）：擬似言語テンプレート拡張の固定テスト。
// (1) エンジン拡張形（基本情報技術者試験 科目B の実問題で実例を確認した形）が
//     実走して公式解答と一致すること。
// (2) 実例の無い隣接形は従来どおり名指しで止まること。
// (3) テンプレート49件のデータ整合（id 一意・出典必須・解答と実走結果の一致）。
// (4) renderExplanation が試験形式フィールド（問題・選択肢・解答・解説・出典）を
//     描き、持たないテンプレートでは従来どおり壊れないこと。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { simulatePseudo } from "../js/types/pseudo/engine.js";
import { pseudoDefinition } from "../js/types/pseudo/index.js";
import { TEMPLATES } from "../js/types/pseudo/templates.js";

const byId = (id) => TEMPLATES.find((t) => t.id === id);
const sim = (t, model) => pseudoDefinition.simulate(t.code, model ?? t.model ?? {});
const ret = (r) => r.paths[0].vars["戻り値"];

// ---------------------------------------------------------------------------
// (1) エンジン拡張形の実走
// ---------------------------------------------------------------------------

test("fix65 8ビット型・ビット演算・2進リテラル：セット問6 rev(01001011)=11010010", () => {
  const r = sim(byId("pseudo-exam-sample-set-q6"), { args: [75] });
  assert.equal(r.error, undefined);
  assert.equal(ret(r), 210);
});

test("fix65 8ビット型・▽：令和8年度問2 complement(5)=251（公式解答カ）", () => {
  const r = sim(byId("pseudo-exam-r08-q2"), { args: [5] });
  assert.equal(r.error, undefined);
  assert.equal(ret(r), 251);
});

test("fix65 正の平方根・2乗：令和5年度問5 コサイン類似度 ≒ 0.98387（公式解答エ）", () => {
  const r = sim(byId("pseudo-exam-r05-q5"));
  assert.equal(r.error, undefined);
  assert.ok(Math.abs(ret(r) - 0.9838699100999074) < 1e-12, String(ret(r)));
});

test("fix65 正の平方根の整数部分・÷の余り：令和5年度問1 素数列挙（公式解答ア）", () => {
  const r = sim(byId("pseudo-exam-r05-q1"));
  assert.equal(r.error, undefined);
  assert.deepEqual(ret(r), [2, 3, 5, 7, 11, 13, 17, 19]);
});

test("fix65 入れ替える文・全要素出力文：令和5年度問3 α初回出力 2 1 3 5 4（公式解答エ）", () => {
  const r = sim(byId("pseudo-exam-r05-q3"));
  assert.equal(r.error, undefined);
  const texts = r.paths[0].outputs.map((o) => o.text);
  assert.equal(texts[0], "2 1 3 5 4");
  assert.deepEqual(r.paths[0].vars.data, [1, 2, 3, 4, 5]);
});

test("fix65 で割り切れる（原典形）：セット問2 の4パターン", () => {
  const code = `○文字列型: fizzBuzz(整数型: num)
 文字列型: result
 if (num が 3と5 で割り切れる)
 result ← "3 と 5 で割り切れる"
 elseif (num が 3 で割り切れる)
 result ← "3 で割り切れる"
 elseif (num が 5 で割り切れる)
 result ← "5 で割り切れる"
 else
 result ← "3 でも 5 でも割り切れない"
 endif
 return result`;
  const cases = [[15, "3 と 5 で割り切れる"], [9, "3 で割り切れる"], [10, "5 で割り切れる"], [7, "3 でも 5 でも割り切れない"]];
  for (const [num, expected] of cases) {
    const r = simulatePseudo(code, { args: [num] });
    assert.equal(r.fatal, undefined);
    assert.equal(r.paths[0].vars["戻り値"], expected, `num=${num}`);
  }
  // テンプレート側（mod 転記版）も同じ結果になる。
  const t = sim(byId("pseudo-exam-sample-set-q2"));
  assert.equal(ret(t), "3 と 5 で割り切れる");
});

test("fix65 小数点以下を切り上げた値：セット問14 findRank と五数要約", () => {
  const t = byId("pseudo-exam-sample-set-q14");
  const r = sim(t, { args: [[10, 20, 30, 40, 50, 60, 70, 80, 90, 100], 0.25] });
  assert.equal(r.error, undefined);
  assert.equal(ret(r), 40); // i = ceil(0.25 × 9) = 3 → sortedData[4]
  const driver = simulatePseudo(t.code + "\n実数型の配列: ans ← summarize({1, 2, 3, 4, 5, 6, 7, 8, 9, 10})", {});
  assert.equal(driver.fatal, undefined);
  assert.deepEqual(driver.paths[0].vars.ans, [1, 4, 6, 8, 10]);
});

test("fix65 の戻り値を出力・と等しくない：セット問8 が構文受理され実行される", () => {
  const r = sim(byId("pseudo-exam-sample-set-q8"));
  assert.equal(r.error, undefined); // fatal でない
  assert.equal(r.paths.filter((p) => p.error).length, 0);
  // PrioQueue は問題文定義クラスのため取出値は実行時に決まる値として出力される。
  assert.ok(r.paths.some((p) => p.outputs.length > 0));
});

test("fix65 1文字だけから成る文字列：サンプル問5 が構文受理される（メソッドは実行時に決まる値）", () => {
  const r = sim(byId("pseudo-exam-sample-q5"));
  assert.equal(r.error, undefined);
  assert.equal(r.paths.filter((p) => p.error).length, 0);
  assert.equal(r.paths[0].vars.s1, "a");
  assert.equal(r.paths[0].vars.s2, "b");
});

// ---------------------------------------------------------------------------
// (2) 隣接形は従来どおり止まる
// ---------------------------------------------------------------------------

test("fix65 隣接形は未対応のまま：で割り切れない／3乗／x を出力する", () => {
  const neg = simulatePseudo("整数型: n ← 6\n論理型: b ← (n が 3 で割り切れない)", {});
  assert.ok(neg.fatal || neg.paths[0].error);
  const cube = simulatePseudo("整数型: x ← 2\n整数型: y ← xの3乗", {});
  assert.ok(cube.fatal || cube.paths[0].error);
  const out = pseudoDefinition.simulate("整数型: x ← 1\nx を出力する", {});
  assert.ok(out.error);
  assert.equal(out.error.category, "未対応");
});

// ---------------------------------------------------------------------------
// (3) 49件のデータ整合と実走
// ---------------------------------------------------------------------------

test("fix65 テンプレートは49件・id一意・試験形式フィールドと出典が必須", () => {
  assert.equal(TEMPLATES.length, 49);
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, 49);
  const symbols = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク", "ケ", "コ"];
  for (const t of TEMPLATES) {
    assert.ok(t.source, `${t.id}: source（出典）が必須`);
    assert.ok(t.question && t.explanation && t.answerText, `${t.id}: 試験形式フィールド`);
    assert.ok(t.explanation.length >= 800, `${t.id}: 解説は800字以上（実測 ${t.explanation.length}）`);
    assert.ok(Array.isArray(t.choices) && t.choices.length >= 4, `${t.id}: 選択肢`);
    t.choices.forEach((c, i) => assert.ok(c.startsWith(symbols[i] + " "), `${t.id}: 選択肢[${i}] は ${symbols[i]} 始まり`));
    assert.ok(t.choices.some((c) => c.startsWith(t.answer + " ")), `${t.id}: 解答記号が選択肢にある`);
    assert.ok(Array.isArray(t.refs), `${t.id}: refs は配列`);
  }
});

test("fix65 全49件の実走：fatal は無し（読解専用1件を除く）", () => {
  // pseudo-exam-sample-set-q10 は当初、引数 pos が実行時に決まる分岐の
  // 片側で未定義のメンバ参照になるパスを含んでいたが、統合時に駆動部
  // （3要素リストの構築＋delNode(2) の呼出し）を code へ同梱して解消した
  // ため、パスエラーの許容は置かない（全件で許容しない）。
  const pathErrorAllowed = new Set([]);
  for (const t of TEMPLATES) {
    if (!t.code || !t.code.trim()) {
      assert.equal(t.id, "pseudo-exam-sample-set-q15", "code 空はミニマックス法だけ");
      assert.deepEqual(t.refs, []);
      continue;
    }
    const r = sim(t);
    assert.equal(r.error, undefined, `${t.id}: fatal ${r.error?.message}`);
    if (!pathErrorAllowed.has(t.id)) {
      assert.equal(r.paths.filter((p) => p.error).length, 0, `${t.id}: パスエラー`);
    }
  }
});

test("fix65 公式解答との一致（実走で数値・出力が確定する問題）", () => {
  const expectRet = {
    "pseudo-exam-sample-q4": [[1, 2, 2, 3, 3, 4, 5], [1, 2, 3, 4, 5, 4, 5], [3, 2, 2, 1, 3, 2, 1]],
    "pseudo-exam-sample-set-q3": [3, 5, 6, 12, 17, 21],
    "pseudo-exam-sample-set-q4": 6,
    "pseudo-exam-sample-set-q7": 120,
    "pseudo-exam-sample-set-q11": [1, 2, 3, 4, 5, 6],
    "pseudo-exam-sample-set-q12": 0.4,
    "pseudo-exam-sample-set-q13": 2,
    "pseudo-exam-sample-set-q16": [227, 129, 130],
    "pseudo-exam-r05-q1": [2, 3, 5, 7, 11, 13, 17, 19],
    "pseudo-exam-r06-q1": 3,
    "pseudo-exam-r06-q2": 18,
    "pseudo-exam-r07-q1": 6,
    "pseudo-exam-r07-q2": 4,
    "pseudo-exam-r07-q3": true,
    "pseudo-exam-r07-q4": [3, 6],
    "pseudo-exam-r07-q5": [[80, 8], [60, 6]],
    "pseudo-exam-r08-q4": [10, 20, 30, 40],
    "pseudo-exam-r08-q5": [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]],
  };
  for (const [id, expected] of Object.entries(expectRet)) {
    assert.deepEqual(ret(sim(byId(id))), expected, id);
  }
  // 出力で問う問題
  assert.deepEqual(sim(byId("pseudo-exam-sample-set-q1")).paths[0].outputs.map((o) => o.text), ["3, 2"]);
  assert.deepEqual(sim(byId("pseudo-exam-r05-q2")).paths[0].outputs.map((o) => o.text), ["“C”", "“B”", "“A”", "“C”"]);
  assert.deepEqual(sim(byId("pseudo-exam-r06-q5")).paths[0].outputs.map((o) => o.text), ["“D”, 1.5"]);
  // 変数の最終状態で問う問題
  assert.deepEqual(sim(byId("pseudo-exam-sample-q2")).paths[0].vars.array, [5, 4, 3, 2, 1]);
  assert.deepEqual(sim(byId("pseudo-exam-r05-q4")).paths[0].vars.hashArray, [-1, 18, -1, 3, 11]);
  assert.deepEqual(sim(byId("pseudo-exam-r06-q4")).paths[0].vars.merged, [1, 2, 3, 4]);
  assert.deepEqual(sim(byId("pseudo-exam-r08-q1")).paths[0].vars.data, [9, 1, 2, 3, 4, 5, 6, 7, 8]);
  // r08-q3 は統合時に駆動部（func1(5)／func2(5)）を code へ同梱したため、
  // 戻り値は自動呼出しではなく駆動部の変数 a／b で確認する（両関数とも11）。
  const r08q3 = sim(byId("pseudo-exam-r08-q3")).paths[0].vars;
  assert.deepEqual([r08q3.a, r08q3.b], [11, 11]);
  // 作り替え8件（rework-notes の実測どおり）
  assert.equal(sim(byId("pseudo-fee"), { args: [6] }).paths[0].vars["戻り値"], 300);
  const calc = sim(byId("pseudo-calc")).paths[0].vars;
  assert.deepEqual([calc.q, calc.r, calc.d, calc.s], [3, 1, 3.5, 15]);
  assert.equal(sim(byId("pseudo-sum")).paths[0].vars.total, 21);
  assert.deepEqual(sim(byId("pseudo-reverse")).paths[0].vars.data, [40, 30, 20, 10]);
  assert.equal(sim(byId("pseudo-search")).paths[0].vars.pos, 3);
  assert.equal(sim(byId("pseudo-gcd")).paths[0].vars.g, 6);
  const stack = sim(byId("pseudo-stack")).paths[0].vars;
  assert.deepEqual([stack.x, stack.top], [20, 1]);
});

// ---------------------------------------------------------------------------
// (4) renderExplanation の描画（app.js から関数を取り出して検証）
// ---------------------------------------------------------------------------

function loadRenderExplanation() {
  const src = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const start = src.indexOf("function renderExplanation");
  const end = src.indexOf("function renderTemplates");
  assert.ok(start >= 0 && end > start);
  const code = src.slice(start, end);
  const makeEl = () => ({
    children: [], text: undefined, className: "", hidden: false,
    append(...kids) { this.children.push(...kids); },
    replaceChildren() { this.children = []; },
  });
  const box = makeEl();
  const el = (tag, text, cls) => { const n = makeEl(); n.tag = tag; n.text = text; n.className = cls || ""; return n; };
  const linkedText = (text) => { const n = makeEl(); n.text = text; return n; };
  const factory = new Function("$", "el", "linkedText", "reference", "applyReferenceOnlyMark", "refArticle", `${code}; return renderExplanation;`);
  const render = factory(() => box, el, linkedText, [], () => {}, () => makeEl());
  return { render, box };
}

function texts(node, out = []) {
  if (typeof node.text === "string") out.push(node.text);
  for (const c of node.children || []) texts(c, out);
  return out;
}

test("fix65 renderExplanation：問題・選択肢・解答・解説・出典を表示し、順序は出典が最後", () => {
  const { render, box } = loadRenderExplanation();
  const t = byId("pseudo-exam-r05-q1");
  render(t);
  const all = texts(box);
  const joined = all.join("\n");
  assert.ok(joined.includes(t.question), "問題文が表示される");
  for (const c of t.choices) assert.ok(joined.includes(c), `選択肢 ${c.slice(0, 8)}…`);
  assert.ok(joined.includes(t.answerText), "解答が表示される");
  assert.ok(joined.includes(t.explanation), "詳しい解説が表示される");
  assert.ok(joined.includes(t.source), "出典が表示される（必須）");
  // 並び：問題・選択肢（上部）→ 解答・解説・出典（下部）の順。
  const idx = (s) => joined.indexOf(s);
  assert.ok(idx(t.question) < idx(t.answerText), "問題が解答より上");
  assert.ok(idx(t.answerText) < idx(t.explanation), "解答が解説より上");
  assert.ok(idx(t.explanation) < idx(t.source), "出典が最後");
  assert.equal(box.hidden, false);
});

test("fix65 renderExplanation：フィールドを持たないテンプレートでも壊れない", () => {
  const { render, box } = loadRenderExplanation();
  assert.doesNotThrow(() => render({ id: "x", title: "t", intro: "i", code: "整数型: a ← 1" }));
  assert.deepEqual(texts(box), ["t", "i"]);
  assert.doesNotThrow(() => render(null));
  assert.equal(box.hidden, true);
});
