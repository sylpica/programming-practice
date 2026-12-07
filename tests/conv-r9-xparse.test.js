// CONV-R9-XPARSE（収束判定ラウンド第8試行・横断レーン：パーサ／字句＋構文受理）
// 第7試行の14家族の兄弟探しと、実 CPython 3.12.3 差分バッテリー419件
// （第1弾330＋他方言23＋第2弾81＋エッジ8。詳細は
// docs/audit/CONV-R9-XPARSE.md）で見つけた新規欠陥6家族の回帰テスト。
// 正は全て実 CPython 3.12.3 の compile+exec 実測。
//
// XPARSE-R9-1（engine.js parseAtom 辞書／parsePostfix2 スライス）：
// 辞書キーとスライス下限の代入式判定が、読み終わった AST ノードだけで
// 行われていたため、丸かっこで囲んだ正当な代入式（{(x := 1): 'a'}、
// a[(x := 0):2]）まで虚偽に SyntaxError で拒否していた。丸かっこは
// AST に残らないため、読み始める前の先頭トークンが「(」なら判定を
// 発火させない。丸かっこ無しの形は従来どおり拒否する。
// XPARSE-R9-2（同 parseWith）：項目リスト全体を丸かっこで囲む形
// （Python 3.10 以降で正当。with (Ctx() as a, Ctx() as b):）を虚偽に
// 拒否していた。閉じかっこの直後がヘッダの「:」である場合だけ、
// かっこ内を項目リストとして読む。式だけを囲む形と混在形
// （実 CPython でも SyntaxError）は従来経路のまま。
// XPARSE-R9-3（同 parseDef）：「*」の引数（裸・名前つき）が2回以上
// 書けるようになっており、def f(*a, *b): 等を無言で受理していた。
// XPARSE-R9-4（同 parseTry）：try の節の順序・重複が無検証で、
// except の後の finally の後ろの except／else、else の重複、
// except 無しの else、finally の重複を無言で受理していた
// （else は末尾チェックの対象外だった）。
// XPARSE-R9-5（同 decodePyStr）：str の \N エスケープ——{文字名} が
// 無い形（'\N'、'\N '）をリテラル文字として無言で受理し、閉じの
// 無い '\N{' も未対応扱いにしていた（いずれも実 CPython では
// SyntaxError）。逆に bytes では \N はエスケープ自体が存在せず
// リテラルとして正当なのに、b'\N{abc}' を虚偽に拒否していた。
// XPARSE-R9-6（同 parseDef／parseClass／parseStatement）：PEP 695 の
// 型パラメータ（def f[T]／class C[T]）と型エイリアス文（type X = int）
// が、原因を指さない汎用文言の SyntaxError で止まっていた。
// match／async と同じ名前指し停止（未対応）に揃える。「type」を
// 名前として使う正当な文は影響しないことも併せて固定する。
import test from "node:test";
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
    const em = loaded.engineModule;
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

async function run(id, code) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  if (id === "autohotkey") model.event = null;
  return d.simulate(code, model);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const kindOf = (r) => (errOf(r)?.message || "").split("：")[0];
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));

const pyErr = async (code, kind = "SyntaxError") => {
  const r = await run("python", code);
  assert.ok(errOf(r), `受理されてしまった: ${code}`);
  assert.equal(kindOf(r), kind, `${code} => ${errOf(r).message}`);
};
const pyOk = async (code, expected) => {
  const r = await run("python", code);
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, code);
};

// ------------------------------------------------------------- R9-1 括弧つき代入式の位置
test("XPARSE-R9-1 辞書キー・スライス下限の括弧つき代入式は通り、無括弧は拒否", async () => {
  await pyOk("print({(x := 1): 'a'})", ["{1: 'a'}"]);
  await pyOk("print({((x := 1)): 'a'})", ["{1: 'a'}"]);
  await pyOk("print({(x := 1): 'a' for _ in range(1)})", ["{1: 'a'}"]);
  await pyOk("print({(x := 1): (y := 2)})", ["{1: 2}"]);
  await pyOk("print({1: 'a', (y := 2): 'b'})", ["{1: 'a', 2: 'b'}"]);
  await pyOk("a = [1, 2, 3]\nprint(a[(x := 0):2])", ["[1, 2]"]);
  await pyOk("a = [1, 2, 3]\nprint(a[(x := 0):])", ["[1, 2, 3]"]);
  await pyErr("print({x := 1: 'a'})");
  await pyErr("a = [1, 2, 3]\nprint(a[x := 0:2])");
});

// ------------------------------------------------------------- R9-2 with の括弧リスト
const CTX = "class Ctx:\n    def __enter__(self):\n        return 7\n    def __exit__(self, *a):\n        return False\n";
test("XPARSE-R9-2 with の括弧で囲んだ項目リストは通り、混在形は拒否", async () => {
  await pyOk(CTX + "with (Ctx() as a):\n    print(a)", ["7"]);
  await pyOk(CTX + "with (Ctx() as a, Ctx() as b):\n    print(a + b)", ["14"]);
  await pyOk(CTX + "with (Ctx() as a,):\n    print(a)", ["7"]);
  await pyOk(CTX + "with (Ctx() as a): print(a)", ["7"]);
  await pyOk(CTX + "with (Ctx()) as a:\n    print(a)", ["7"]);
  await pyErr(CTX + "with (Ctx() as a), Ctx() as b:\n    print(a + b)");
  await pyErr(CTX + "with ((Ctx() as a)):\n    print(a)");
});

// ------------------------------------------------------------- R9-3 def の「*」は1回だけ
test("XPARSE-R9-3 def の「*」引数の2回目は SyntaxError", async () => {
  await pyErr("def f(*a, *b):\n    return 1\nprint(f())");
  await pyErr("def f(*a, *):\n    return 1\nprint(f())");
  await pyErr("def f(*, *):\n    return 1\nprint(f())");
  await pyErr("def f(a, *b, *c):\n    return 1\nprint(f(1))");
  await pyErr("def f(a, *, b, *, c):\n    return 1\nprint(f(1, b=2, c=3))");
  await pyOk("def f(a, *b, **c):\n    return len(b)\nprint(f(1, 2, 3))", ["2"]);
});

// ------------------------------------------------------------- R9-4 try 節の順序・重複
test("XPARSE-R9-4 try の節の順序違反・重複は SyntaxError", async () => {
  await pyErr("try:\n    pass\nfinally:\n    pass\nexcept ValueError:\n    pass");
  await pyErr("try:\n    pass\nexcept ValueError:\n    pass\nfinally:\n    pass\nelse:\n    pass");
  await pyErr("try:\n    pass\nexcept ValueError:\n    pass\nelse:\n    pass\nelse:\n    pass");
  await pyErr("try:\n    pass\nfinally:\n    pass\nelse:\n    pass");
  await pyErr("try:\n    pass\nexcept ValueError:\n    pass\nelse:\n    pass\nexcept TypeError:\n    pass");
  await pyErr("try:\n    pass\nexcept ValueError:\n    pass\nfinally:\n    pass\nfinally:\n    pass");
  await pyOk("try:\n    pass\nexcept ValueError:\n    pass\nelse:\n    pass\nfinally:\n    pass\nprint('ok')", ["ok"]);
  await pyOk("try:\n    pass\nfinally:\n    pass\nprint('ok')", ["ok"]);
});

// ------------------------------------------------------------- R9-5 \N エスケープ
test("XPARSE-R9-5 str の不正な \\N は SyntaxError、bytes／raw ではリテラル", async () => {
  await pyErr("x = '\\N'\nprint(x)");
  await pyErr("x = '\\N '\nprint(x)");
  await pyErr("x = '\\N{'\nprint(x)");
  await pyErr("x = '\\N{LATIN SMALL LETTER A}'\nprint(x)", "未対応");
  await pyOk("x = b'\\N'\nprint(len(x))", ["2"]);
  await pyOk("x = b'\\N{abc}'\nprint(len(x))", ["7"]);
  await pyOk("x = r'\\N'\nprint(len(x))", ["2"]);
});

// ------------------------------------------------------------- R9-6 型パラメータ・型エイリアス文
test("XPARSE-R9-6 PEP 695 構文は名前指し停止、「type」の名前利用は通る", async () => {
  await pyErr("def f[T](x):\n    return x\nprint(f(1))", "未対応");
  await pyErr("def f[T: int](x):\n    return x\nprint(f(1))", "未対応");
  await pyErr("class C[T]:\n    pass", "未対応");
  await pyErr("type X = int\nprint('ok')", "未対応");
  await pyErr("type X[T] = list\nprint('ok')", "未対応");
  await pyOk("type = 5\nprint(type)", ["5"]);
  await pyOk("def f(type):\n    return type\nprint(f(3))", ["3"]);
  await pyOk("type = [1]\ntype[0] = 9\nprint(type[0])", ["9"]);
});
