// 修正バッチ81・XFUNC-FX レーン（fix81-fx-parser）回帰テスト
// 対象（集中ラウンド F6、証跡 work/focus-f6-evidence/xfunc-fx-report.md
// §3 が正本）:
// - F6-XFUNC-FX-01（P2）: 三項演算子の真値枝先頭が文字列 "." のとき、
//   `?.` 先読み照合（種別ガードなし）が誤発し、正当な JS／C# を
//   「オプショナルチェーン」として虚偽停止していた。
// - F6-XFUNC-FX-02（P2）: 真値枝先頭が文字列 "?" のとき、`??` 先読み
//   照合が誤発し、正当な三項演算子が停止していた。
// - F6-XFUNC-FX-03（P3）: primary() の種別ガードなしスプレッド照合に
//   より、式先頭の文字列 "." 3連続並置がスプレッドと誤帰属されていた
//   （停止自体は実 Node と同じく正しい。帰属のみの差）。
// 是正（統括裁定 CP0、RG-1173 と同方式）: 先読み照合（?.／??）と
//   primary() のスプレッド帰属へトークン種別ガード
//   （`?.k !== "string"`）を拡張した。対象は共有パーサ
//   js/core/script.js の3箇所（?? 先読み／?. 先読み／primary() の
//   スプレッド照合）と、C# 経路の js/core/c-family.js の `?` 分岐の
//   先読み2箇所（?? 名指し／?. の break）。C# の三項は c-family 側の
//   分岐が実経路であり、script.js だけでは C# 形が是正されないことを
//   実測で確認したため同方式のガードを併せて付けた。本物の
//   "."／"?" トークンは k が "string" ではないため、本物の
//   オプショナルチェーン／null 合体／スプレッドの挙動は不変。
// オラクル: JS は実 Node v24.22.1 で対象形・対照形を直接実行して
//   実測（対象形は全て正常、並置形は SyntaxError）。C# は実 csc
//   （SDK 8.0.428、csc 4.11.0）で対象形＋本物 ??／?. を含むプログラム
//   がコンパイル成功することを実測した。
import { test } from "node:test";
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
    const em = loaded?.engineModule;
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

const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const runWith = async (id, code, model) => {
  const d = await ready(id);
  return d.simulate(code, model || structuredClone(d.model.defaults), {
    operations: 100000000,
    milliseconds: 120000,
  });
};
const varsOf = (r) => (r.paths || []).map((p) => p.vars);

/* ============ F6-XFUNC-FX-01: 真値枝先頭の文字列 "."（JS） ============ */

test("F6-01 JS: 三項の真値枝先頭が文字列 \".\" でもオプショナルチェーンと誤認しない", async () => {
  const t = await runWith("javascript", 'let a={b:1}; let y = a ? "." : "z";');
  assert.equal(errOf(t), null);
  assert.equal(varsOf(t)[0].y, ".");
  const f = await runWith("javascript", 'let a=null; let y = a ? "." : "z";');
  assert.equal(errOf(f), null);
  assert.equal(varsOf(f)[0].y, "z");
  const sq = await runWith("javascript", "let a={b:1}; let y = a ? '.' : 'z';");
  assert.equal(errOf(sq), null);
  assert.equal(varsOf(sq)[0].y, ".");
  const mem = await runWith("javascript", 'let a={b:1}; let y = a ? "." .length : 0;');
  assert.equal(errOf(mem), null);
  assert.equal(varsOf(mem)[0].y, 1);
  const both = await runWith("javascript", 'let a={b:1}; let y = a ? "." : ".";');
  assert.equal(errOf(both), null);
  assert.equal(varsOf(both)[0].y, ".");
});

/* ============ F6-XFUNC-FX-02: 真値枝先頭の文字列 "?"（JS） ============ */

test("F6-02 JS: 三項の真値枝先頭が文字列 \"?\" でも null 合体と誤認しない", async () => {
  const t = await runWith("javascript", 'let a={b:1}; let y = a ? "?" : "z";');
  assert.equal(errOf(t), null);
  assert.equal(varsOf(t)[0].y, "?");
  const f = await runWith("javascript", 'let a=null; let y = a ? "?" : "z";');
  assert.equal(errOf(f), null);
  assert.equal(varsOf(f)[0].y, "z");
});

/* ============ F6-XFUNC-FX-01／02: C# 形 ============ */

test("F6-01 C#: 三項の真値枝先頭が文字列 \".\" でも虚偽停止しない", async () => {
  const t = await runWith("csharp", 'bool a = true; string y = a ? "." : "z";');
  assert.equal(errOf(t), null);
  assert.equal(varsOf(t)[0].y, ".");
  const f = await runWith("csharp", 'bool a = false; string y = a ? "." : "z";');
  assert.equal(errOf(f), null);
  assert.equal(varsOf(f)[0].y, "z");
});

test("F6-02 C#: 三項の真値枝先頭が文字列 \"?\" でも虚偽停止しない", async () => {
  const t = await runWith("csharp", 'bool a = true; string y = a ? "?" : "z";');
  assert.equal(errOf(t), null);
  assert.equal(varsOf(t)[0].y, "?");
  const f = await runWith("csharp", 'bool a = false; string y = a ? "?" : "z";');
  assert.equal(errOf(f), null);
  assert.equal(varsOf(f)[0].y, "z");
});

/* ============ F6-XFUNC-FX-03: primary() のスプレッド帰属 ============ */

test("F6-03 JS: 式先頭の文字列 \".\" 3連続並置は停止するがスプレッドと誤帰属しない", async () => {
  const r = await runWith("javascript", 'let x = "." "." ".";');
  assert.ok(errOf(r));
  assert.ok(!String(errOf(r)).includes("スプレッド"), errOf(r));
  assert.equal(varsOf(r)[0]?.x, undefined);
});

/* ============ 対照: 本物の ?.／??／スプレッドは不変 ============ */

test("対照 JS: 本物のオプショナルチェーン a?.b は従来どおり名指し停止", async () => {
  for (const code of ['let a={b:1}; let y = a?.b;', 'let a=null; let y = a?.b;']) {
    const r = await runWith("javascript", code);
    assert.equal(errOf(r), "この構文は説明に対応していません：オプショナルチェーン（?.）", code);
  }
});

test("対照 JS: 本物の null 合体 a ?? b は従来どおり評価する", async () => {
  const n = await runWith("javascript", 'let a=null; let y = a ?? "z";');
  assert.equal(errOf(n), null);
  assert.equal(varsOf(n)[0].y, "z");
  const v = await runWith("javascript", 'let a=5; let y = a ?? "z";');
  assert.equal(errOf(v), null);
  assert.equal(varsOf(v)[0].y, 5);
});

test("対照 C#: 本物の ?. は名指し停止・本物の ?? は未対応の名指し停止で不変", async () => {
  const oc = await runWith("csharp", 'string s = "x"; string y = s?.ToString();');
  assert.equal(errOf(oc), "この構文は説明に対応していません：オプショナルチェーン（?.）");
  const nc = await runWith("csharp", 'string a = null; string y = a ?? "z";');
  assert.equal(errOf(nc), "この構文は説明に対応していません：null 合体演算子 ?? は未対応です");
});

test("対照 JS: 式先頭の本物スプレッド [...a] は従来どおり名指し停止", async () => {
  const r = await runWith("javascript", "let a=[1,2]; let b=[...a, 3]; let z=b[2];");
  assert.equal(errOf(r), "この構文は説明に対応していません：スプレッド構文（...）");
});

test("対照 JS: 文字列 \".\" のメンバーアクセス等の正当形は不変", async () => {
  const dot = await runWith("javascript", 'let y = "." .length;');
  assert.equal(errOf(dot), null);
  assert.equal(varsOf(dot)[0].y, 1);
  const dots = await runWith("javascript", 'let y = "..." .length;');
  assert.equal(errOf(dots), null);
  assert.equal(varsOf(dots)[0].y, 3);
  const plain = await runWith("javascript", 'let a={b:1}; let y = a ? "x" : "z";');
  assert.equal(errOf(plain), null);
  assert.equal(varsOf(plain)[0].y, "x");
});

/* ============ 非回帰: RG-1173 の宣言範囲（fix80 の対象形）は不変 ============ */

test("非回帰: RG-1173 の本物スプレッド／残余は不変・文字列形は引き続き停止", async () => {
  const spread = await runWith("javascript", "let a={x:1}; let o={...a}; let y=o.x;");
  assert.equal(errOf(spread), null);
  assert.equal(varsOf(spread)[0].y, 1);
  const rest = await runWith("javascript", "let [a, ...r] = [1,2,3]; let z=r[0];");
  assert.equal(errOf(rest), null);
  assert.equal(varsOf(rest)[0].z, 2);
  const bad = await runWith("javascript", 'let a={x:1}; let o={"." "." "." a}; let y=o.x;');
  assert.ok(errOf(bad));
  assert.equal(varsOf(bad)[0]?.y, undefined);
});
