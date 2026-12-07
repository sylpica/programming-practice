// バッチ66（fix66-pseudo レーン）：第22試行の擬似言語欠陥の固定テスト。
// (1) XPLAT-R23-01：set-q7（階乗の再帰）が初期モデルでも決定的であること。
//     エンジンの打ち切りは壁時計ではなく決定的な実行量予算に基づくこと。
// (2) XPLAT-R23-02：set-q6／set-q14／r08-q2 の explanation から陳腐化した
//     「実行できない」主張が消え、実走で公式解答が再現できること。
// (3) DOCS-R23-01：note の「エンジン未対応・実行できない」記述（8件）が
//     現行エンジンの実態に書き換わっていること。set-q3 の note は対象外
//     （原典形が現行エンジンでも未対応であることを実測で確認済み）。
// (4) UC-XDATA-R23-01：note の工程履歴的記述・内部ファイル参照が除去
//     されていること。
// (5) PSEUDO-R29-01（第28試行で DOCS-R23-04 の前提を置換）：r05-q3 の駆動文 sort(1, 5) は原典どおり code 中に1回だけであること。
// (6) 全49件×両モデル（自前／初期）の実走で fatal・パスエラーが無いこと。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { simulatePseudo } from "../js/types/pseudo/engine.js";
import { pseudoDefinition } from "../js/types/pseudo/index.js";
import { TEMPLATES } from "../js/types/pseudo/templates.js";

const byId = (id) => TEMPLATES.find((t) => t.id === id);
const sim = (t, model) => pseudoDefinition.simulate(t.code, model ?? t.model ?? {});
const ret = (r) => r.paths[0].vars["戻り値"];
const hash = (r) => crypto.createHash("sha256").update(JSON.stringify(r)).digest("hex");

// ---------------------------------------------------------------------------
// (1) XPLAT-R23-01 決定性
// ---------------------------------------------------------------------------

test("fix66 set-q7 初期モデル：5回実行でパス数・トレース・集約が完全一致する", () => {
  const t = byId("pseudo-exam-sample-set-q7");
  const hashes = new Set();
  let first;
  for (let i = 0; i < 5; i++) {
    const r = pseudoDefinition.simulate(t.code, {});
    hashes.add(hash(r));
    if (i === 0) first = r;
    assert.equal(r.paths.length, first.paths.length, `回 ${i}: パス数`);
    assert.equal(r.error, undefined);
    assert.equal(r.paths.filter((p) => p.error).length, 0);
  }
  assert.equal(hashes.size, 1, "集約ハッシュが1種類に定まる");
  // 打ち切りの告知は正直に付く（深さ上限）。
  assert.equal(first.truncated, true);
  assert.ok(first.reasons.some((x) => x.includes("呼出しの深さの上限")), JSON.stringify(first.reasons));
});

test("fix66 set-q7 自前モデル（args=[5]）：戻り値120・1パスで決定的", () => {
  const t = byId("pseudo-exam-sample-set-q7");
  for (let i = 0; i < 3; i++) {
    const r = sim(t);
    assert.equal(r.paths.length, 1);
    assert.equal(ret(r), 120);
    assert.equal(r.truncated, false);
  }
});

test("fix66 エンジンに壁時計依存が無い（決定的予算へ置換済み）", () => {
  const src = fs.readFileSync(new URL("../js/types/pseudo/engine.js", import.meta.url), "utf8");
  assert.ok(!src.includes("Date.now()"), "Date.now() による打ち切りが残っていない");
  assert.ok(!src.includes("performance.now()"), "performance.now() による打ち切りが残っていない");
  assert.ok(src.includes("DETERMINISTIC_OPS_BUDGET"), "決定的な実行量予算が定義されている");
});

test("fix66 決定的予算：分岐爆発＋繰返しで予算に達し、2回実行が完全一致する", () => {
  const ifs = ["a", "b", "c", "d", "e", "f", "gg", "h"]
    .map((v, i) => ` if (${v} ＝ ${i})\n y ← y + 1\n endif`).join("\n");
  const code = `○整数型: g(整数型: a, 整数型: b, 整数型: c, 整数型: d, 整数型: e, 整数型: f, 整数型: gg, 整数型: h)
 整数型: y ← 0
${ifs}
 for (i を 1 から 100 まで 1 ずつ増やす)
 y ← y + 1
 endfor
 return y`;
  const r1 = pseudoDefinition.simulate(code, {});
  const r2 = pseudoDefinition.simulate(code, {});
  assert.equal(hash(r1), hash(r2), "予算打ち切りでも再実行が一致する");
  assert.equal(r1.truncated, true);
  assert.ok(r1.reasons.some((x) => x.includes("実行量の上限（決定的な予算）")), JSON.stringify(r1.reasons));
});

// ---------------------------------------------------------------------------
// (2) XPLAT-R23-02 explanation の陳腐化主張の除去と実走一致
// ---------------------------------------------------------------------------

test("fix66 set-q6／set-q14／r08-q2 の explanation に「実行できない」主張が無い", () => {
  for (const id of ["pseudo-exam-sample-set-q6", "pseudo-exam-sample-set-q14", "pseudo-exam-r08-q2"]) {
    const e = byId(id).explanation;
    assert.ok(!e.includes("実行できません"), `${id}: 実行できません`);
    assert.ok(!e.includes("対応範囲外"), `${id}: 対応範囲外`);
    assert.ok(!e.includes("未対応のため"), `${id}: 未対応のため`);
    assert.ok(!e.includes("手計算で検証しました"), `${id}: 手計算で検証しました`);
    assert.ok(!e.includes("手計算による検証です"), `${id}: 手計算による検証です`);
  }
});

test("fix66 3件は実走で公式解答と一致する（rev 210／complement 251／五数要約）", () => {
  assert.equal(ret(sim(byId("pseudo-exam-sample-set-q6"), { args: [75] })), 210);
  assert.equal(ret(sim(byId("pseudo-exam-r08-q2"), { args: [5] })), 251);
  const q14 = byId("pseudo-exam-sample-set-q14");
  const drv = simulatePseudo(q14.code + "\n実数型の配列: ans ← summarize({0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1})", {});
  assert.equal(drv.fatal, undefined);
  assert.deepEqual(drv.paths[0].vars.ans, [0.1, 0.4, 0.6, 0.8, 1]);
  const fr = sim(q14, { args: [[10, 20, 30, 40, 50, 60, 70, 80, 90, 100], 0.25] });
  assert.equal(ret(fr), 40);
});

// ---------------------------------------------------------------------------
// (3)(4)(5) note の是正
// ---------------------------------------------------------------------------

const DOCS_R23_01_NOTES = [
  "pseudo-exam-r05-q1", "pseudo-exam-r05-q3", "pseudo-exam-r05-q5",
  "pseudo-exam-sample-set-q6", "pseudo-exam-sample-set-q14", "pseudo-exam-r08-q2",
  "pseudo-exam-sample-set-q2", "pseudo-exam-sample-set-q16",
];

test("fix66 DOCS-R23-01：対象8件の note に「未対応のため／実行できない」が無い", () => {
  for (const id of DOCS_R23_01_NOTES) {
    const n = byId(id).note || "";
    assert.ok(!n.includes("未対応のため"), `${id}: 未対応のため`);
    assert.ok(!n.includes("実行できない"), `${id}: 実行できない`);
    assert.ok(!n.includes("対応範囲外"), `${id}: 対応範囲外`);
    assert.ok(!n.includes("実行検証は不可"), `${id}: 実行検証は不可`);
  }
});

test("fix66 set-q3 の note の理由形は現行でも事実（原典形は未対応で止まる）", () => {
  // DOCS-R23-01 の対象外として監査で分離された件。原典形
  // 「(tail ＋ in[i]) の結果を追加する」は現行エンジンでも受理されず
  // 未対応で止まるため、note の「未対応のため等価形に転記した」は事実。
  const orig = "○整数型の配列: makeNewArray(整数型の配列: in)\n 整数型の配列: out ← {}\n 整数型: i, tail\n outの末尾 に in[1]の値 を追加する\n for (i を 2 から inの要素数 まで 1 ずつ増やす)\n tail ← out[outの要素数]\n outの末尾 に (tail ＋ in[i]) の結果を追加する\n endfor\n return out";
  const r = simulatePseudo(orig, { args: [[3, 2, 1, 6, 5, 4]] });
  assert.ok(r.fatal, "原典形は fatal で止まる");
  assert.equal(r.fatal.category, "未対応");
  assert.ok((byId("pseudo-exam-sample-set-q3").note || "").includes("未対応のため"));
});

test("fix66 UC-XDATA-R23-01：全 note に工程履歴・内部ファイル参照が無い", () => {
  const banned = ["sample-notes.md", "r05-r06-notes.md", "取り込み時", "統合時の調整", "既存テストの要件", "下書き"];
  for (const t of TEMPLATES) {
    const n = t.note || "";
    for (const w of banned) assert.ok(!n.includes(w), `${t.id}: note に「${w}」が残る`);
  }
});

test("fix72 PSEUDO-R29-01：r05-q3 の駆動文 sort(1, 5) は code 中に1回だけ（原典は1回）", () => {
  const t = byId("pseudo-exam-r05-q3");
  assert.equal((t.code.match(/sort\(1, 5\)/g) || []).length, 1, "code の駆動文 sort(1, 5) は1回だけ");
  assert.ok(t.note.includes("sort(1, 5)"), "note に駆動文への言及がある");
  assert.ok(t.note.includes("1回"), "note に1回のみである記録がある");
  assert.ok(!t.note.includes("2回続けて"), "note に重複を保持する旧記述が無い");
});

// ---------------------------------------------------------------------------
// (6) 全49件×両モデルの実走
// ---------------------------------------------------------------------------

test("fix66 全49件を自前・初期の両モデルで実走：fatal・パスエラーなし", () => {
  assert.equal(TEMPLATES.length, 49);
  for (const t of TEMPLATES) {
    if (!t.code || !t.code.trim()) {
      assert.equal(t.id, "pseudo-exam-sample-set-q15", "code 空は読解専用のみ");
      continue;
    }
    for (const model of [t.model ?? {}, {}]) {
      const r = pseudoDefinition.simulate(t.code, model);
      assert.equal(r.error, undefined, `${t.id}: fatal ${r.error?.message}`);
      assert.equal(r.paths.filter((p) => p.error).length, 0, `${t.id}: パスエラー`);
    }
  }
});

test("fix66 実走内訳の基礎：問題文定義で実行時決定になるのは3件だけ", () => {
  // 戻り値が問題文定義の外部関数・メソッドに依存し、具体入力でも
  // 確定値にならないもの（分類 B）。それ以外は引数指定・駆動文を含む
  // 実走で公式解答が確定値として再現できる（分類 A、代表値で確認）。
  for (const id of ["pseudo-exam-sample-q5", "pseudo-exam-sample-set-q5", "pseudo-exam-sample-set-q8"]) {
    const r = sim(byId(id));
    assert.equal(r.error, undefined, id);
    assert.ok(JSON.stringify(r.paths).includes("実行時に決まる"), `${id}: 実行時決定の表示`);
  }
});
