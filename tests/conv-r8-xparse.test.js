// CONV-R8-XPARSE（収束判定ラウンド第7試行・横断レーン：パーサ／字句＋構文受理）
// 第6試行是正（R7-1〜R7-9）家族の別構文位置での兄弟探しで見つけた
// 新規欠陥14家族＋評価側追随1件の回帰テスト。
// 正は実 CPython 3.12.3（compile+exec 実測。突合バッテリー381件は
// docs/audit/CONV-R8-XPARSE.md に記録）。
//
// XPARSE-R8-1（engine.js parseIfExp／parseExprList ほか）：丸かっこ無しの
// 代入式（:=）が書けない位置（式文・代入右辺・return・複合代入右辺・
// for 反復対象・注釈・三項 else・スライス範囲・辞書キー／値・キーワード
// 引数値・assert・with 項目・raise・引数既定値・except 式・「*」「**」
// 被演算子、連鎖形 x := y := 5）が無言で受理されていた。tc.noWalrus
// （消費型フラグ）で位置ごとに禁止する。合法位置（if/while 条件・
// 位置引数・単独添字・表示の要素・内包表記の要素／条件・class 基底）は
// 従来どおり通ることも併せて固定する。
// XPARSE-R8-2（同 parseGens）：内包表記の反復対象（in の右側）の部分木
// 内の代入式は場所を問わず SyntaxError（括弧つき・表示内・引数内・
// 入れ子内包内も）。従来は括弧つき形を受理して実行していた。
// XPARSE-R8-3（同 validateScopeDecls walkExpr）：内包表記の要素・条件・
// 2番目以降の反復対象に置いた代入式の束縛（PEP 572 で包含スコープに
// 属する）が global／nonlocal 整合検査から漏れ、宣言との矛盾を無言で
// 受理していた。代入式だけを収集する走査を追加。
// XPARSE-R8-4（同 eval の walrus／compResults／genPull）：内包表記内の
// 代入式の実行時束縛が内包表記の子環境に捨てられ、関数内では後続の
// 読みが UnboundLocalError、モジュール直下では束縛が消えていた。
// 子環境（__compChild）を遡って包含スコープへ束縛する（評価側の追随。
// PYENGINE レーンと重なる変更）。
// XPARSE-R8-5（同 parseDef）：def ヘッダの検証欠落群——既定値ありの
// 後の既定値なし位置引数、引数名の重複（*／**／位置専用を跨ぐ）、
// def 名・引数名へのキーワード、「**」の後の引数、「/」の位置規則
// （前置引数なし・「*」の後・2回）は全て実 CPython では SyntaxError
// だが無言で受理していた（キーワード専用引数の既定値順は合法で通す）。
// XPARSE-R8-6（同 parseClass／parseTry／parsePostfix2／validateImportTokens
// 等のキーワード判定）：クラス名・except の as 名もキーワード不可。
// XPARSE-R8-7（同 parsePostfix2 呼び出し）：キーワード引数／「**」の後の
// 位置引数、「**」の後の「*」、キーワード引数名の重複とキーワード名、
// 単独でないジェネレータ式引数が無言受理（実行時 TypeError の虚偽帰属や
// 後勝ち計算）だった。全てパース時に SyntaxError。「*」は通常の
// キーワード引数の後ろには置ける（実測）ので通す。
// XPARSE-R8-8（同 parseSimple）：注釈つき代入の兄弟——添字・属性への
// 注釈つき代入（d['k']: int = 5 等）が虚偽拒否されていた（受理へ）。
// 逆に注釈つき連鎖代入（x: int = y = 5）と注釈＋複合代入
// （x: int += 1）は SyntaxError なのに無言受理だった（拒否へ）。
// XPARSE-R8-9（同 parseSimple del）：del の対象リスト末尾カンマ
// （del x,／del a, b,）が虚偽拒否されていた。
// XPARSE-R8-10（同 lexText／TC.isName／各キーワード判定）：識別子の
// 同一性は NFKC、キーワード性は生の綴り（raw）で判定するのが実
// CPython の規則だが、アプリは正規化後の綴りでキーワード判定して
// いたため、全角の「ｉｆ」等の正当な識別子を虚偽拒否していた。
// NAME トークンに raw を保持し、全キーワード判定を raw 基準へ。
// XPARSE-R8-11（同 parsePostfix2 属性）：属性名へのキーワード使用
// （c.if 等）は読み書きとも SyntaxError なのに、書きは無言受理・
// 読みは AttributeError の虚偽帰属だった（match 等のソフト
// キーワードは正当で通す）。
// XPARSE-R8-12（同 lexText）：文字列接頭辞の無効な組み合わせ
// （rr／ru／bb／bu／ff／fu／ur／ub／uf／uu）が無言受理されていた
// （ub は bytes として解釈される場合もあった）。有効集合は単独
// r／b／f／u と rb／br／rf／fr のみ。
// XPARSE-R8-13（同 splitLines）：行継続バックスラッシュの後ろに空白・
// タブ・コメントが続く形が、行継続として受理されるか汎用エラーに
// なっていた（実 CPython では全て SyntaxError）。名指しで止める。
// XPARSE-R8-14（同 parseWith／validateScopeDecls）：with の as 対象は
// タプル・添字・属性も正当だが単独名しか受けず虚偽拒否していた
// （カンマは項目区切りとして解釈。星付き単独対象は SyntaxError）。
// また関数内・クラス内の「from … import *」は SyntaxError なのに
// 無言受理だった（モジュール直下の try／if 内は正当で通す）。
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

// ------------------------------------------------------------- R8-1 代入式の禁止位置
test("XPARSE-R8-1 丸かっこ無しの代入式が書けない位置では SyntaxError、合法位置は通る", async () => {
  for (const code of [
    "x := 5",
    "y = x := 5",
    "def f():\n    return x := 5\nprint(f())",
    "y = 1\ny += x := 2",
    "for i in x := [1]:\n    print(i)",
    "x: y := 5",
    "print(1 if True else x := 2)",
    "a = [1, 2, 3]\nprint(a[x := 1:2])",
    "a = [1, 2, 3]\nprint(a[0:x := 2])",
    "print({x := 1: 'a'})",
    "print({'a': x := 1})",
    "print({k: x := 1 for k in ['a']})",
    "def f(a=0):\n    return a\nprint(f(a=x := 1))",
    "assert x := True",
    "assert True, x := 1",
    "raise x := ValueError('e')",
    "def f(a=x := 1):\n    return a\nprint(f())",
    "x := y := 5",
    "try:\n    pass\nexcept x := ValueError:\n    pass",
    "def f(*a):\n    return len(a)\nprint(f(*x := [1]))",
  ]) await pyErr(code);
  // 合法位置（丸かっこ・条件・引数・表示要素・単独添字・基底）は通る
  await pyOk("print(x := 5)", ["5"]);
  await pyOk("if x := 5:\n    print(x)", ["5"]);
  await pyOk("a = [1, 2, 3]\nprint(a[x := 1])", ["2"]);
  await pyOk("print([x := 1, 2])", ["[1, 2]"]);
  await pyOk("print({'a': (x := 1)})", ["{'a': 1}"]);
  await pyOk("class C(x := object):\n    pass\nprint('ok')", ["ok"]);
});

// ------------------------------------------------------------- R8-2 内包表記の反復対象
test("XPARSE-R8-2 内包表記の反復対象の中の代入式は場所を問わず SyntaxError", async () => {
  for (const code of [
    "print([i for i in (x := [1, 2])])",
    "print([i for i in [x := 1]])",
    "print([i for i in range(x := 2)])",
    "print([i for i in [j for j in [x := 1]]])",
    "print([j for i in range(2) for j in (x := [i])])",
  ]) await pyErr(code);
  await pyOk("print([i for i in range(2)])", ["[0, 1]"]);
});

// ------------------------------------------------------------- R8-3 内包表記の代入式と宣言整合
test("XPARSE-R8-3 内包表記の要素・条件の代入式も global／nonlocal 宣言と矛盾すれば SyntaxError", async () => {
  await pyErr("def f():\n    ys = [(x := 1) for _ in range(1)]\n    global x\n    print(ys)\nf()");
  await pyErr("def f():\n    ys = [i for i in range(3) if (x := i) > 0]\n    global x\n    print(ys)\nf()");
  await pyErr("def g():\n    x = 0\n    def f():\n        ys = [(x := 1) for _ in range(1)]\n        nonlocal x\n        print(ys)\n    f()\ng()");
});

// ------------------------------------------------------------- R8-4 内包表記の代入式の実行時束縛
test("XPARSE-R8-4 内包表記内の代入式は包含スコープに束縛される（PEP 572）", async () => {
  await pyOk("def f():\n    ys = [(x := i) for i in range(3)]\n    return x\nprint(f())", ["2"]);
  await pyOk("ys = [(x := i) for i in range(3)]\nprint(x)", ["2"]);
});

// ------------------------------------------------------------- R8-5 def ヘッダ
test("XPARSE-R8-5 def ヘッダの規則（既定値順・重複・キーワード・「**」の後・「/」）", async () => {
  for (const code of [
    "def f(a=1, b):\n    return a\nprint(f(1, 2))",
    "def f(a, a):\n    return a\nprint(f(1, 2))",
    "def f(a, *a):\n    return a\nprint(f(1))",
    "def f(a, /, a):\n    return a\nprint(f(1, 2))",
    "def if(a):\n    return a",
    "def f(class):\n    return 1",
    "def f(**a, b):\n    return 1\nprint(f())",
    "def f(/):\n    return 1",
    "def f(*b, /):\n    return 1",
    "def f(a, /, b, /):\n    return a",
    "def f(a=1, /, b):\n    return b",
  ]) await pyErr(code);
  await pyOk("def f(*, a=1, b):\n    return b\nprint(f(b=2))", ["2"]); // キーワード専用は対象外
  await pyOk("def f(**a,):\n    return 1\nprint(f())", ["1"]);
  await pyOk("def f(a, /, b):\n    return a + b\nprint(f(1, 2))", ["3"]);
  await pyOk("def f(a=1, /):\n    return a\nprint(f())", ["1"]);
});

// ------------------------------------------------------------- R8-6 クラス名・except as 名
test("XPARSE-R8-6 クラス名と except の as 名にキーワードは使えない", async () => {
  await pyErr("class for:\n    pass");
  await pyErr("try:\n    raise ValueError\nexcept ValueError as if:\n    print(1)");
  await pyOk("try:\n    raise ValueError\nexcept ValueError as e:\n    print('caught')", ["caught"]);
});

// ------------------------------------------------------------- R8-7 呼び出し引数
test("XPARSE-R8-7 呼び出し引数の文法（順序・重複・ジェネレータ式）", async () => {
  for (const code of [
    "def f(a, b=0):\n    return a\nprint(f(b=1, 2))",
    "def f(a):\n    return a\nprint(f(**{'a': 1}, 2))",
    "def f():\n    return 1\nprint(f(**{}, *[1]))",
    "def f(a=0):\n    return a\nprint(f(a=1, a=2))",
    "def f(**k):\n    return 1\nprint(f(if=1))",
    "print(sum(1, x for x in [1]))",
    "print(sum(x for x in [1], 2))",
    "print(sum(x for x in [1],))",
  ]) await pyErr(code);
  await pyOk("def f(*a, b=0):\n    return a\nprint(f(b=1, *[2]))", ["(2,)"]); // 「*」はキーワード引数の後でも可
  await pyOk("print(sum(x for x in [1, 2]))", ["3"]);
});

// ------------------------------------------------------------- R8-8 注釈つき代入
test("XPARSE-R8-8 注釈つき代入は添字・属性も受理し、連鎖と複合代入は SyntaxError", async () => {
  await pyOk("d = {}\nd['k']: int = 5\nprint(d['k'])", ["5"]);
  await pyOk("class C:\n    pass\nc = C()\nc.v: int = 7\nprint(c.v)", ["7"]);
  await pyOk("d = {}\nd['k']: int\nprint('ok')", ["ok"]);
  await pyErr("x: int = y = 5");
  await pyErr("x: int += 1");
  await pyErr("d = {}\nd['k']: int += 1");
});

// ------------------------------------------------------------- R8-9 del 末尾カンマ
test("XPARSE-R8-9 del の対象リストの末尾カンマは正当", async () => {
  await pyOk("x = 1\ndel x,\nprint('ok')", ["ok"]);
  await pyOk("a = 1\nb = 2\ndel a, b,\nprint('ok')", ["ok"]);
  await pyOk("x = 1\ndel x,; print('ok')", ["ok"]);
});

// ------------------------------------------------------------- R8-10 NFKC とキーワード性
test("XPARSE-R8-10 全角のキーワード形は識別子として正当（同一性は NFKC）", async () => {
  await pyOk("ｉｆ = 1\nprint(ｉｆ)", ["1"]);
  await pyOk("ｘ = 1\nprint(x)", ["1"]);
  await pyOk("Ｔｒｕｅ = 1\nprint(Ｔｒｕｅ)", ["1"]);
  await pyOk("def f():\n    ｒｅｔｕｒｎ = 3\n    return ｒｅｔｕｒｎ\nprint(f())", ["3"]);
  await pyErr("if = 1"); // ASCII のキーワードは従来どおり不可
});

// ------------------------------------------------------------- R8-11 属性名のキーワード
test("XPARSE-R8-11 属性名のキーワードは読み書きとも SyntaxError、ソフトキーワードは通る", async () => {
  await pyErr("class C:\n    pass\nc = C()\nc.if = 1");
  await pyErr("class C:\n    pass\nc = C()\nprint(c.class)");
  await pyErr("class C:\n    pass\nc = C()\nprint(c.None)");
  await pyOk("class C:\n    pass\nc = C()\nc.match = 1\nc.type = 2\nprint(c.match + c.type)", ["3"]);
  await pyOk("class C:\n    pass\nc = C()\nc.ｉｆ = 3\nprint(c.ｉｆ)", ["3"]);
});

// ------------------------------------------------------------- R8-12 文字列接頭辞
test("XPARSE-R8-12 文字列接頭辞の無効な組み合わせは SyntaxError", async () => {
  for (const p of ["rr", "ru", "bb", "bu", "ff", "fu", "ur", "ub", "uf", "uu", "bf", "fb"])
    await pyErr(`x = ${p}'a'\nprint(x)`);
  await pyOk("x = rb'a'\nprint(len(x))", ["1"]);
  await pyOk("x = RF'{1}'\nprint(x)", ["1"]);
  await pyOk("x = u'a'\nprint(x)", ["a"]);
});

// ------------------------------------------------------------- R8-13 行継続バックスラッシュ
test("XPARSE-R8-13 行継続バックスラッシュの後ろの空白・コメントは SyntaxError", async () => {
  await pyErr("x = 1 + \\ \n    2\nprint(x)");
  await pyErr("x = 1 + \\\t\n    2\nprint(x)");
  await pyErr("x = 1 + \\ # c\n    2\nprint(x)");
  await pyErr("x = 1 + \\# c\n    2\nprint(x)");
  await pyOk("x = 1 + \\\n    2\nprint(x)", ["3"]);
  await pyOk('s = "a#b"\nprint(s)', ["a#b"]); // 文字列内の # は対象外
});

// ------------------------------------------------------------- R8-14 with as 対象と import *
test("XPARSE-R8-14 with の as 対象（タプル・添字・属性）と import * のスコープ", async () => {
  const ctx = "class Ctx:\n    def __enter__(self):\n        return VAL\n    def __exit__(self, *a):\n        return False\n";
  await pyOk(ctx.replace("VAL", "(1, 2)") + "with Ctx() as (a, b):\n    print(a + b)", ["3"]);
  await pyOk("d = {}\n" + ctx.replace("VAL", "9") + "with Ctx() as d['k']:\n    print(d['k'])", ["9"]);
  await pyOk("class H:\n    pass\nh = H()\n" + ctx.replace("VAL", "5") + "with Ctx() as h.v:\n    print(h.v)", ["5"]);
  await pyOk(ctx.replace("VAL", "4") + "with Ctx() as v:\n    print(v)", ["4"]);
  await pyOk(ctx.replace("VAL", "1") + "with Ctx() as a, Ctx() as b:\n    print(a + b)", ["2"]); // カンマは項目区切り
  await pyErr("with open('x') as *a:\n    pass");
  await pyErr("def f():\n    from os import *\n    return 1\nprint(f())");
  await pyErr("class C:\n    from os import *\nprint(1)");
  await pyOk("from os import *\nprint('ok')", ["ok"]);
  await pyOk("try:\n    from os import *\nexcept ImportError:\n    pass\nprint('ok')", ["ok"]);
});
