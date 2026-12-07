// CONV-R7-XPARSE（収束判定ラウンド第6試行・横断レーン：パーサ／字句＋構文受理）
// 第5試行是正の保持を全構文位置で再検証する過程で見つけた新規欠陥6家族の回帰テスト。
// 正は実 CPython 3.12.3（compile+exec 実測）。
//
// XPARSE-R7-1（js/types/python/engine.js parseStatement の import 分岐）：
// import／from 文が行全体を1ノードとして取り込んでいたため、
// 「import os; print(1)」で後続文が無言で消え、import 自体も汚染された
// テキストで虚偽の未対応になっていた。「import os; import sys as 5」の
// ジャンクも検証されなかった。parseSimple の再構成テキストへ委譲して修正。
// XPARSE-R7-2（同 parseStatement の '@' 分岐）：デコレータ行の末尾
// ジャンク（「@deco; print(1)」「@deco junk」「@deco;」）を無言で受理
// していた。式の後にトークンが残れば SyntaxError で止める。
// XPARSE-R7-3（同 validateScopeDecls 新設）：global／nonlocal の
// スコープ整合性検査（宣言前の代入・使用、引数との衝突、global∩nonlocal、
// モジュールレベルの nonlocal）が皆無で、実 CPython がコンパイル時に
// SyntaxError とするプログラムを無言で受理していた。束縛形は実測で確定
// （代入／拡張代入／注釈付き代入（値なし含む）／for 対象／with as／
// except as／del／ウォルラス／def・class 名）。import 束縛と内包表記の
// 対象・内側の読みは実 CPython でも合法なので数えない（実測）。
// XPARSE-R7-4（同 parsePostfix2 の添字）：タプル添字の要素位置に
// スライスが来ると虚偽の SyntaxError になっていた（「a[1:2, 0]」等）。
// 要素を slicelit として保持し、辞書キー同一性（dictKeyId）にも slice
// 形を追加。空要素「a[1,,2]」「a[,]」は名指しで SyntaxError。
// XPARSE-R7-5（同 lexText の isNameC）：識別子にゼロ幅接合子 U+200D／
// 非接合子 U+200C を含めていたが、実 CPython 3.12.3 は両方を拒否し、
// アプリ自身の str.isidentifier 実装とも矛盾していた。除去して統一。
// XPARSE-R7-6（同 parseAtom／parseCompItem の星オペランド＋
// validateStarPlacement 新設）：星付き要素のオペランドは bitwise_or
// レベルまでで、「[*a if c else b]」「[*a and b]」等を無言で受理して
// いた。また裸の星「x = *[2]」が評価時まで SyntaxError にならず、
// 前の文の出力が先に出ていた。オペランドを parseBitOr に絞り、配置
// 検査をパース時に行う。呼び出し引数の星は三項も合法（実測）なので
// 従来どおり parseExpr のまま。
// XPARSE-R7-7（同 validateStmtContext 新設）：return／break／continue
// の文脈検査が実行時だけだったため、実行されない分岐の中では無言で
// 受理され（else 節のモジュール直下 break 等）、同じ行の先行文は
// エラーの前に出力されていた。パース時に検証する（ループの else 節は
// ループの外、def でループ文脈リセット、class で両方リセット）。
// XPARSE-R7-8（同 parseProgram）：先頭の論理行のインデントをブロック
// 基準として取り込み、字下げして始まるプログラムを無言で受理して
// いた。先頭行のインデント > 0 は IndentationError とする。
// XPARSE-R7-9（同 parseSimple の式文）：式文がタプル表示を取れず、
// 「print(x) ,」「a, b」等の正当な式文を虚偽に拒否していた。
// parseExprList にそろえて受理する。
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

// ------------------------------------------------------------- R7-1 import ;
test("XPARSE-R7-1 import行の「;」後続文が消えず、ジャンクは SyntaxError になる", async () => {
  const r1 = await run("python", "import os; print(1)");
  assert.equal(errOf(r1), null, `エラーになった: ${errOf(r1)?.message}`);
  assert.deepEqual(outs(r1), ["1"]);
  const r2 = await run("python", "import math; print(math.floor(3.7))");
  assert.equal(errOf(r2), null);
  assert.deepEqual(outs(r2), ["3"]);
  const r3 = await run("python", "from os import path; print(path.sep)");
  assert.equal(errOf(r3), null);
  assert.deepEqual(outs(r3), ["/"]);
  const r4 = await run("python", "import os. path\nprint(os.path.sep)");
  assert.equal(errOf(r4), null, `ドット前空白が受理されない: ${errOf(r4)?.message}`);
  assert.deepEqual(outs(r4), ["/"]);
  for (const code of ["import os; import sys as 5", "import os; x = ", "from os import path; import os as 5"]) {
    const r = await run("python", code);
    assert.ok(errOf(r), `受理されてしまった: ${code}`);
    assert.equal(kindOf(r), "SyntaxError", `${code} => ${errOf(r).message}`);
  }
});

// ------------------------------------------------------------- R7-2 decorator
test("XPARSE-R7-2 デコレータ行の末尾ジャンクは SyntaxError になる", async () => {
  for (const code of ["@deco; print(1)", "@deco junk\ndef f():\n    pass", "@deco;\ndef f():\n    pass"]) {
    const r = await run("python", code);
    assert.ok(errOf(r), `受理されてしまった: ${JSON.stringify(code)}`);
    assert.equal(kindOf(r), "SyntaxError", `${JSON.stringify(code)} => ${errOf(r).message}`);
  }
  const ok = await run("python", "def deco(f):\n    return f\n@deco\ndef g():\n    return 5\nprint(g())");
  assert.equal(errOf(ok), null, `正当なデコレータが壊れた: ${errOf(ok)?.message}`);
  assert.deepEqual(outs(ok), ["5"]);
});

// ------------------------------------------------------------- R7-3 scope decls
test("XPARSE-R7-3 global/nonlocal の宣言前束縛・使用は SyntaxError になる", async () => {
  const bad = [
    "x = 1\nglobal x",
    "def f():\n    x = 1\n    global x\nf()",
    "def f():\n    print(x)\n    global x\nf()",
    "def f(x):\n    global x\nf(1)",
    "def f():\n    global x\n    nonlocal x\nf()",
    "nonlocal x",
    "def f():\n    print((x := 1))\n    global x\nf()",
    "def f():\n    del x\n    global x\nf()",
    "def f():\n    for x in range(2):\n        pass\n    global x\nf()",
    "class C:\n    x = 1\n    global x",
  ];
  for (const code of bad) {
    const r = await run("python", code);
    assert.ok(errOf(r), `受理されてしまった: ${JSON.stringify(code)}`);
    assert.equal(kindOf(r), "SyntaxError", `${JSON.stringify(code)} => ${errOf(r).message}`);
  }
});

test("XPARSE-R7-3 import束縛と内包表記は宣言前でも合法（実 CPython 実測）", async () => {
  const r1 = await run("python", "def f():\n    global os\n    import os\n    print(os.path.sep)\nf()\nprint(os.path.sep)");
  assert.equal(errOf(r1), null, `import 束縛が誤検出された: ${errOf(r1)?.message}`);
  assert.deepEqual(outs(r1), ["/", "/"]);
  // import が global 宣言より前にある形も実 CPython では合法で SyntaxError に
  // ならないこと（パーサ側の性質）だけをここでは固定する。実行時の束縛先が
  // 宣言位置に依存する問題は評価器側の観察として報告書に記録した
  // （CONV-R7-XPARSE 観察 O-3、PY-ENGINE 領域）。
  const r1b = await run("python", "def f():\n    import os\n    global os\n    print(os.path.sep)\nf()");
  assert.notEqual(kindOf(r1b), "SyntaxError", `合法な形が SyntaxError になった: ${errOf(r1b)?.message}`);
  const r2 = await run("python", "def f():\n    ys = [x for x in range(3)]\n    global x\n    print(ys)\nf()");
  assert.equal(errOf(r2), null, `内包表記が誤検出された: ${errOf(r2)?.message}`);
  assert.deepEqual(outs(r2), ["[0, 1, 2]"]);
  const r3 = await run("python", "def f():\n    x = 1\n    def g():\n        global x\n        x = 2\n    g()\n    print(x)\nx = 0\nf()\nprint(x)");
  assert.equal(errOf(r3), null, `入れ子スコープが誤検出された: ${errOf(r3)?.message}`);
  assert.deepEqual(outs(r3), ["1", "2"]);
});

// ------------------------------------------------------------- R7-4 subscripts
test("XPARSE-R7-4 タプル添字のスライス要素が正しく扱われる", async () => {
  const r1 = await run("python", "a = [10, 20, 30]\nprint(a[0:2, 0])");
  assert.ok(errOf(r1), "リストへのタプル添字が受理されてしまった");
  assert.equal(kindOf(r1), "TypeError", `=> ${errOf(r1).message}`);
  const r2 = await run("python", "a = [10, 20, 30]\ntry:\n    a[1:2, 0]\nexcept TypeError:\n    print('TE')");
  assert.equal(errOf(r2), null);
  assert.deepEqual(outs(r2), ["TE"]);
  const r3 = await run("python", "d = {}\nd[(slice(1, 2), 3)] = 'x'\nprint(d[1:2, 3])");
  assert.equal(errOf(r3), null, `=> ${errOf(r3)?.message}`);
  assert.deepEqual(outs(r3), ["x"]);
  const r4 = await run("python", "d = {}\nd[0, 1:3] = 'y'\nprint(d[(0, slice(1, 3))])");
  assert.equal(errOf(r4), null, `=> ${errOf(r4)?.message}`);
  assert.deepEqual(outs(r4), ["y"]);
  const r5 = await run("python", "a = [10, 20, 30]\nprint(a[*[1], 2:3])");
  assert.ok(errOf(r5));
  assert.equal(kindOf(r5), "TypeError", `=> ${errOf(r5).message}`);
  for (const code of ["a = [1, 2]\nprint(a[1,,2])", "a = [1, 2]\nprint(a[,])"]) {
    const r = await run("python", code);
    assert.ok(errOf(r), `空要素が受理されてしまった: ${code}`);
    assert.equal(kindOf(r), "SyntaxError", `${code} => ${errOf(r).message}`);
  }
});

// ------------------------------------------------------------- R7-5 ZWJ/ZWNJ
test("XPARSE-R7-5 ゼロ幅接合子・非接合子を含む識別子は SyntaxError になる", async () => {
  const r1 = await run("python", "x‍ = 1");
  assert.ok(errOf(r1), "ZWJ 入り識別子が受理されてしまった");
  assert.equal(kindOf(r1), "SyntaxError", `=> ${errOf(r1).message}`);
  assert.ok(errOf(r1).message.includes("U+200D"), `名指しでない: ${errOf(r1).message}`);
  const r2 = await run("python", "x‌y = 1");
  assert.ok(errOf(r2), "ZWNJ 入り識別子が受理されてしまった");
  assert.equal(kindOf(r2), "SyntaxError", `=> ${errOf(r2).message}`);
});

// ------------------------------------------------------------- R7-6 starred
test("XPARSE-R7-6 星付き要素のオペランド文法と配置検査", async () => {
  const bad = [
    "a = [1]\nc = True\nb = [2]\nprint([*a if c else b])",
    "a = [1]\nprint([*a and a])",
    "print({*[1] if False else [9, 8]})",
    "x = not [1]\nprint([*not x])",
  ];
  for (const code of bad) {
    const r = await run("python", code);
    assert.ok(errOf(r), `受理されてしまった: ${JSON.stringify(code)}`);
    assert.equal(kindOf(r), "SyntaxError", `${JSON.stringify(code)} => ${errOf(r).message}`);
  }
  // 裸の星はパース時に止まり、前の文の出力も出ない（実 CPython と同じ）
  const rBare = await run("python", "print(1)\nx = *[2]");
  assert.ok(errOf(rBare), "裸の星が受理されてしまった");
  assert.equal(kindOf(rBare), "SyntaxError");
  assert.deepEqual(outs(rBare), [], `出力が先に出てしまった: ${JSON.stringify(outs(rBare))}`);
  // 二項演算と呼び出し引数の三項は合法（実 CPython 実測）
  const ok1 = await run("python", "print([*[1] + [2]])");
  assert.equal(errOf(ok1), null, `=> ${errOf(ok1)?.message}`);
  assert.deepEqual(outs(ok1), ["[1, 2]"]);
  const ok2 = await run("python", "print(*[1] if False else [9])");
  assert.equal(errOf(ok2), null, `=> ${errOf(ok2)?.message}`);
  assert.deepEqual(outs(ok2), ["9"]);
});

// ------------------------------------------------------------- R7-7 context
test("XPARSE-R7-7 return/break/continue の文脈はパース時に検証される", async () => {
  const bad = [
    "return",
    "print(1); return",
    "if True:\n    pass\nelse:\n    break\nprint(1)",
    "if False:\n    continue\nprint(1)",
    "print(1); break",
    "def f():\n    if True:\n        pass\n    else:\n        break\n    print(3)\nf()",
    "for i in range(2):\n    pass\nelse:\n    break",
    "class C:\n    return",
    "def f():\n    class C:\n        break\nf()",
  ];
  for (const code of bad) {
    const r = await run("python", code);
    assert.ok(errOf(r), `受理されてしまった: ${JSON.stringify(code)}`);
    assert.equal(kindOf(r), "SyntaxError", `${JSON.stringify(code)} => ${errOf(r).message}`);
    assert.deepEqual(outs(r), [], `エラー前に出力が出てしまった: ${JSON.stringify(code)}`);
  }
  const ok = await run("python", "def f():\n    for i in range(3):\n        if i == 1:\n            continue\n        if i == 2:\n            break\n        print(i)\n    return 9\nprint(f())");
  assert.equal(errOf(ok), null, `正当な文脈が壊れた: ${errOf(ok)?.message}`);
  assert.deepEqual(outs(ok), ["0", "9"]);
});

// ------------------------------------------------------------- R7-8 first-line indent
test("XPARSE-R7-8 先頭行の字下げは IndentationError になる", async () => {
  for (const code of ["    global x\nprint(1)", "  print(1)", "\tprint(1)\nprint(2)"]) {
    const r = await run("python", code);
    assert.ok(errOf(r), `受理されてしまった: ${JSON.stringify(code)}`);
    assert.equal(kindOf(r), "IndentationError", `${JSON.stringify(code)} => ${errOf(r).message}`);
  }
  const ok = await run("python", "# コメント\n\nprint(1)");
  assert.equal(errOf(ok), null);
  assert.deepEqual(outs(ok), ["1"]);
});

// ------------------------------------------------------------- R7-9 tuple stmt
test("XPARSE-R7-9 式文のタプル表示が受理される", async () => {
  const r1 = await run("python", "print(1) ,");
  assert.equal(errOf(r1), null, `=> ${errOf(r1)?.message}`);
  assert.deepEqual(outs(r1), ["1"]);
  const r2 = await run("python", "x = 5\nprint(x) , print(2)");
  assert.equal(errOf(r2), null, `=> ${errOf(r2)?.message}`);
  assert.deepEqual(outs(r2), ["5", "2"]);
  const r3 = await run("python", "x = 5\nx,");
  assert.equal(errOf(r3), null, `=> ${errOf(r3)?.message}`);
  // 裸の星の式文は従来どおり SyntaxError（配置検証）
  const r4 = await run("python", "a = [1]\n*a");
  assert.ok(errOf(r4));
  assert.equal(kindOf(r4), "SyntaxError", `=> ${errOf(r4).message}`);
});
