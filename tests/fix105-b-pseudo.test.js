// 修正バッチ105 クラスタB：擬似言語家族。
// D-ASEM3-R34-01：未確定式ラベル「の商」の構造崩れ（値は未確定のまま、
// 表示構造のみ是正）。presentation.js の unknownDescription が対象。
// G78911-Q11：pseudo-exam-sample-set-q11 の問題文で空欄位置が
// 示されていなかった（binSort() → binSort（　））。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { unknownDescription } from "../js/core/presentation.js";
import { TEMPLATES as templates } from "../js/types/pseudo/templates.js";

async function firstLabel(code) {
  const d = getDefinition("pseudo");
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  assert.ok(p, r.error?.message ?? "no path");
  const t = (p.trace ?? []).map((x) => x.text).find((x) => x.includes("実行時に決まる"));
  return t ?? "";
}

test("D-ASEM3-R34-01: (n+1)÷2 の商 のラベルは構造どおりに表示される", async () => {
  const t = await firstLabel(
    "○整数型: f(整数型: n)\n 整数型: m\n m ← (n ＋ 1) ÷ 2 の商\n return m",
  );
  assert.match(t, /実行時に決まる：（引数 n \+ 1） ÷ 2 の商/);
  assert.doesNotMatch(t, /の商 引数/);
});

test("D-ASEM3-R34-01: 蓄積形・単独形・前置句・優先順位の括弧", async () => {
  let t = await firstLabel(
    "○整数型: f(整数型: n)\n 整数型: c\n c ← 0\n c ← c ＋ (n ÷ 5) の商\n return c",
  );
  assert.match(t, /0 \+ 引数 n ÷ 5 の商/);
  t = await firstLabel(
    "○整数型: f(整数型: n)\n 整数型: m\n m ← (n ＋ 1) の商\n return m",
  );
  assert.match(t, /（引数 n \+ 1） の商/);
  t = await firstLabel(
    "○実数型: f(整数型: n)\n 実数型: r\n r ← (n ＋ 1) の正の平方根\n return r",
  );
  assert.match(t, /正の平方根 （引数 n \+ 1）/);
  t = await firstLabel(
    "○整数型: f(整数型: n)\n 整数型: m\n m ← 10 － (n － 1)\n return m",
  );
  assert.match(t, /10 - （引数 n - 1）/);
  t = await firstLabel(
    "○整数型: f(整数型: n)\n 整数型: m\n m ← (n ＋ 1) × 2\n return m",
  );
  assert.match(t, /（引数 n \+ 1） × 2/);
});

test("D-ASEM3-R34-01: unknownDescription の単体確認（値モデルは不変）", () => {
  const unk = (extra) => ({ kind: "unknown", source: "x", ...extra });
  const n = unk({ source: "引数 n" });
  // の商の入れ子は冪等性により1段に畳まれる。
  const qq = unk({ op: "の商", a: unk({ op: "の商", a: n }) });
  assert.equal(unknownDescription(qq), "引数 n の商");
  // 結合的な同順位連鎖は括弧なし。
  const chain = unk({ op: "+", a: unk({ op: "+", a: n, b: 1 }), b: 2 });
  assert.equal(unknownDescription(chain), "引数 n + 1 + 2");
  // 演算子が未知の子は従来どおり括弧なし。
  const other = unk({ op: "+", a: unk({ op: "カスタム", a: n, b: 1 }), b: 2 });
  assert.equal(unknownDescription(other), "引数 n カスタム 1 + 2");
});

test("G78911-Q11: 問題文に空欄位置（全角括弧＋全角空白）が示される", () => {
  const q = templates.find((t) => t.id === "pseudo-exam-sample-set-q11");
  assert.ok(q);
  assert.match(q.question, /binSort（　）/);
  assert.doesNotMatch(q.question, /binSort\(\)/);
  // 問題文以外のフィールドは不変（正解は従来どおりア）。
  assert.equal(q.answer, "ア");
});
