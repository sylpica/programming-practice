// 修正バッチ82・XFUNC-FX レーン（fix82-fx-parser）回帰テスト
// 対象（集中ラウンド F7、証跡 work/focus-f7-evidence/xfunc-fx-report.md
// §2 と統合報告書 MUSE-CONV-R32-FOCUS-F7.md §2 が正本）:
// - F7-XFUNC-FX-01（P2）: C++ 関数形式キャスト string(...) の先読みが
//   内容 "{" の文字列トークンを波括弧初期化子の "{" と誤認し、
//   string("{") が「式を解釈できません：)」で虚偽停止していた。
// - F7-XFUNC-FX-02（P3）: 推測採用先読みの種別ガード欠落による
//   誤帰属群5表面（JS `2 ** "="` の **= 誤帰属、JS `x ":";` のラベル
//   誤帰属、JS `function "*";` のジェネレータ誤帰属、JS
//   `async x "=>";` のアロー誤帰属、R `a::":"` の ::: 誤帰属）。
// 是正: いずれも RG-1173／バッチ81 と同方式で、先読み照合へ
//   トークン種別ガード（`?.k !== "string"`）を付ける。対象は
//   js/core/c-family.js（string キャストの "{" 照合、C# ラムダ
//   先読み2箇所、文頭ラベル照合、C／C++ の checked 照合）と
//   js/core/script.js（** の "=" 照合、文頭 function の "*" 照合、
//   文頭ラベル照合、primary の function "*"／async "=>" 照合、
//   arrowAhead、R の ::／::: 照合2箇所）。同型表面として実測で
//   誤発を確認した C／C++／C# の文頭ラベル `a ":";`、C／C++ の
//   `checked "{";`、JS の `(a) "=>";`（arrowAhead）も同方式で是正。
//   本物の演算子・構文トークンは k が "string" ではないため、
//   本物の **=／ラベル／ジェネレータ／アロー／::／:::／波括弧
//   初期化／ラムダの挙動は不変（対照テストで固定）。
// オラクル: C++ は実 g++ 13.3 で string("{")／入れ子形が
//   コンパイル・実行正常（exit 0、出力 "{ {"）、string('{') は
//   コンストラクタ不一致でコンパイルエラーであることを実測。
//   JS は実 Node で `2 ** "="` が NaN（正当）、`x ":";`／
//   `function "*";`／`async x "=>";`／`(a) "=>";` がいずれも
//   SyntaxError であることを実測。R は実 R 4.3.3 の parse で
//   a::":" が :: ＋文字列名として解釈されることを実測。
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

/* ============ F7-XFUNC-FX-01: C++ string("{") ============ */

test("FX-01 C++: string(\"{\") は波括弧初期化と誤認されず評価される", async () => {
  const main = await runWith("cpp", 'string y = string("{");');
  assert.equal(errOf(main), null);
  assert.equal(varsOf(main)[0].y, "{");
  const nested = await runWith("cpp", 'string y = string(string("{"));');
  assert.equal(errOf(nested), null);
  assert.equal(varsOf(nested)[0].y, "{");
  const stmt = await runWith("cpp", 'string("{");');
  assert.equal(errOf(stmt), null);
  const ternary = await runWith("cpp", 'bool a = true; string y = a ? string("{") : "z";');
  assert.equal(errOf(ternary), null);
  assert.equal(varsOf(ternary)[0].y, "{");
  const stdForm = await runWith("cpp", 'std::string y = std::string("{");');
  assert.equal(errOf(stdForm), null);
  assert.equal(varsOf(stdForm)[0].y, "{");
  const assign = await runWith("cpp", 'string y; y = string("{");');
  assert.equal(errOf(assign), null);
  assert.equal(varsOf(assign)[0].y, "{");
});

test("FX-01 C++: string('{') は通常経路の引数型エラーで止まる（実 g++ も受理しない）", async () => {
  const r = await runWith("cpp", "string y = string('{');");
  assert.equal(errOf(r), "std::string の引数が文字列ではありません");
  const a = await runWith("cpp", "string y = string('a');");
  assert.equal(errOf(a), "std::string の引数が文字列ではありません");
});

test("FX-01 対照 C++: 他の内容・本物の波括弧初期化は不変", async () => {
  for (const [code, expected] of [
    ['string y = string("x");', "x"],
    ['string y = string("(");', "("],
    ['string y = string("}");', "}"],
    ['string y = string("{{");', "{{"],
    ['string y = string("{x");', "{x"],
    ['string y = string("x{");', "x{"],
    ['string y = string("{}");', "{}"],
    ['string y = string("");', ""],
    ['string y = string({"a"});', "a"],
    ['string y = "{";', "{"],
  ]) {
    const r = await runWith("cpp", code);
    assert.equal(errOf(r), null, code);
    assert.equal(varsOf(r)[0].y, expected, code);
  }
});

/* ============ F7-XFUNC-FX-02-1: JS `2 ** "="` ============ */

test("FX-02 JS: 2 ** \"=\" は **= ではなく ** 演算子として名指される", async () => {
  const r = await runWith("javascript", 'let y = 2 ** "=";');
  assert.equal(errOf(r), "この構文は説明に対応していません：** 演算子");
  const eqeq = await runWith("javascript", 'let y = 2 ** "==";');
  assert.equal(errOf(eqeq), "この構文は説明に対応していません：** 演算子");
  const stmt = await runWith("javascript", 'let a = 1; a ** "=";');
  assert.equal(errOf(stmt), "この構文は説明に対応していません：** 演算子");
});

test("FX-02 対照 JS: 本物の **= は従来どおり **= と名指され、* \"=\" は NaN で評価される", async () => {
  const real = await runWith("javascript", "let y = 2; y **= 3;");
  assert.equal(errOf(real), "この構文は説明に対応していません：**= 演算子");
  const star = await runWith("javascript", 'let y = 2 * "=";');
  assert.equal(errOf(star), null);
  assert.equal(String(varsOf(star)[0].y), "NaN");
});

/* ============ F7-XFUNC-FX-02-2: JS `x ":";` ラベル ============ */

test("FX-02 JS: x \":\"; は停止するがラベルと誤帰属しない", async () => {
  const r = await runWith("javascript", 'x ":";');
  assert.ok(errOf(r));
  assert.ok(!String(errOf(r)).includes("ラベル"), errOf(r));
  const after = await runWith("javascript", 'let x = 1; x ":";');
  assert.ok(errOf(after));
  assert.ok(!String(errOf(after)).includes("ラベル"), errOf(after));
});

test("FX-02 対照 JS: 本物のラベル x: は従来どおり名指し停止", async () => {
  const r = await runWith("javascript", "x: ;");
  assert.equal(errOf(r), "この構文は説明に対応していません：ラベル（x:）");
});

/* ============ F7-XFUNC-FX-02-3: JS `function "*";` ============ */

test("FX-02 JS: function \"*\"; はジェネレータではなく関数定義／関数式として名指される", async () => {
  const stmt = await runWith("javascript", 'function "*";');
  assert.equal(errOf(stmt), "この構文は説明に対応していません：関数定義（function）");
  const expr = await runWith("javascript", 'let f = function "*";');
  assert.equal(errOf(expr), "この構文は説明に対応していません：関数式（function）");
});

test("FX-02 対照 JS: 本物の function* は従来どおりジェネレータと名指される", async () => {
  const r = await runWith("javascript", "function* f() {}");
  assert.equal(errOf(r), "この構文は説明に対応していません：ジェネレータ関数（function*）");
});

/* ============ F7-XFUNC-FX-02-4: JS `async x "=>";` と arrowAhead ============ */

test("FX-02 JS: async x \"=>\"; は停止するがアロー関数と誤帰属しない", async () => {
  const r = await runWith("javascript", 'let f = async x "=>";');
  assert.ok(errOf(r));
  assert.ok(!String(errOf(r)).includes("アロー"), errOf(r));
  const stmt = await runWith("javascript", 'async x "=>";');
  assert.ok(errOf(stmt));
  assert.ok(!String(errOf(stmt)).includes("アロー"), errOf(stmt));
  const paren = await runWith("javascript", 'let a = 1; let y = (a) "=>";');
  assert.ok(errOf(paren));
  assert.ok(!String(errOf(paren)).includes("アロー"), errOf(paren));
});

test("FX-02 対照 JS: 本物の async アロー／括弧形アローは従来どおり名指し停止", async () => {
  const a = await runWith("javascript", "let f = async x => x;");
  assert.equal(errOf(a), "この構文は説明に対応していません：アロー関数（=>）");
  const p = await runWith("javascript", "let f = (x) => x;");
  assert.equal(errOf(p), "この構文は説明に対応していません：アロー関数（=>）");
  const s = await runWith("javascript", 'let y = ("(");');
  assert.equal(errOf(s), null);
  assert.equal(varsOf(s)[0].y, "(");
});

/* ============ F7-XFUNC-FX-02-5: R `a::":"` ============ */

test("FX-02 R: a::\":\" は ::: ではなく :: として名指される", async () => {
  const r = await runWith("r", 'y <- a::":"');
  assert.equal(errOf(r), "この構文は説明に対応していません：名前空間演算子（::）");
  const lead = await runWith("r", 'y <- ::":"');
  assert.equal(errOf(lead), "この構文は説明に対応していません：名前空間演算子（::）");
});

test("FX-02 対照 R: 本物の ::／::: と文字列名形は不変", async () => {
  const ns = await runWith("r", 'y <- a::"b"');
  assert.equal(errOf(ns), "この構文は説明に対応していません：名前空間演算子（::）");
  const triple = await runWith("r", "y <- a:::b");
  assert.equal(errOf(triple), "この構文は説明に対応していません：名前空間演算子（:::）");
  const tripleStr = await runWith("r", 'y <- a:::"b"');
  assert.equal(errOf(tripleStr), "この構文は説明に対応していません：名前空間演算子（:::）");
});

/* ============ 同型表面: C 系の文頭ラベル／checked ============ */

test("FX-02 同型 C系: a \":\"; は停止するがラベルと誤帰属しない（C／C++／C#）", async () => {
  for (const id of ["c", "cpp", "csharp"]) {
    const r = await runWith(id, 'int a = 1; a ":";');
    assert.ok(errOf(r), id);
    assert.ok(!String(errOf(r)).includes("ラベル"), `${id}: ${errOf(r)}`);
  }
});

test("FX-02 同型 C／C++: checked \"{\"; は checked 構文と誤帰属しない", async () => {
  for (const id of ["c", "cpp"]) {
    const r = await runWith(id, 'int checked = 1; checked "{";');
    assert.ok(errOf(r), id);
    assert.ok(!String(errOf(r)).includes("checked"), `${id}: ${errOf(r)}`);
  }
});

test("FX-02 同型 C#: x \"=>\"; はラムダ／アローと誤帰属しない汎用停止のまま", async () => {
  const r = await runWith("csharp", 'string y = x "=>";');
  assert.ok(errOf(r));
  assert.ok(!String(errOf(r)).includes("ラムダ"), errOf(r));
  assert.ok(!String(errOf(r)).includes("アロー"), errOf(r));
});
