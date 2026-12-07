// CONV-R6-XPARSE（収束判定ラウンド第5試行・横断レーン：パーサ／敵対的入力）
// 文レベルパーサの無言受理ファミリーと、添字の星・識別子正規化・
// 行端 Unicode 空白の回帰テスト。
//
// XPARSE-R6-1（js/types/python/engine.js parseSimple）：global／nonlocal
// 文は行末までのトークンから NAME だけを拾い、残りを無言で捨てていた。
// import／from 文も検証が無く、実行側の緩い正規表現が別名や区切りを
// 検証しなかったため、「global * x」「global 5」「import os as 5」
// 「import os,, sys」「from os import *, x」等の構文エラー（実 CPython
// では全て SyntaxError）を無言で受理したり虚偽原因で止めたりしていた。
// XPARSE-R6-2（同 raise）：式の後のトークンを全て読み飛ばしていたため
// 「raise X junk」も受理していた。「from 原因」の形だけを許す。
// XPARSE-R6-3（同 parsePostfix2）：添字の要素位置で starHead を立てて
// おらず、正当な PEP 646 の星付き添字（a[*b] は a[(*b,)] と等価）を
// 虚偽の原因で SyntaxError にしていた。タプル添字として扱う。
// XPARSE-R6-4（同 lexText）：識別子を NFKC 正規化せず、合成済み文字と
// 結合文字の並びを別名として扱っていた（実 CPython は同一名）。
// XPARSE-R6-5（同 splitLines／lexText）：行端の Unicode 空白（U+00A0・
// U+3000 等）が \s+ 除去で無言に消えていた。名指しで止める。あわせて
// 字句エラーの文言で見えない文字を charLabel で名指し、フォーム
// フィードを行中の空白として受理する（実 CPython の規則）。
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

// ------------------------------------------------------------- R6-1 global
test("XPARSE-R6-1 global/nonlocal: ジャンクを含む形は SyntaxError で停止する", async () => {
  const bad = [
    "def f():\n    global * x\n    x = 1\nf()",
    "def f():\n    global 5\nf()",
    "def f():\n    global x y\n    x = 1\nf()",
    "def f():\n    global x,\n    x = 1\nf()",
    "def f():\n    global\n    x = 1\nf()",
    "def f():\n    global x = 5\nf()",
    "def f():\n    global (x)\n    x = 1\nf()",
    "def f():\n    x = 1\n    def g():\n        nonlocal * x\n        x = 2\n    g()\nf()",
  ];
  for (const code of bad) {
    const r = await run("python", code);
    assert.ok(errOf(r), `受理されてしまった: ${JSON.stringify(code)}`);
    assert.equal(kindOf(r), "SyntaxError", `SyntaxError でない: ${JSON.stringify(code)} => ${errOf(r).message}`);
  }
  // 正当な形は従来どおり動く
  const ok = await run("python", "def f():\n    global x, y\n    x = 1\n    y = 2\nx = 0\ny = 0\nf()\nprint(x + y)");
  assert.equal(errOf(ok), null);
  assert.deepEqual(outs(ok), ["3"]);
});

test("XPARSE-R6-1 import/from: 文法に合わない形は SyntaxError で停止する", async () => {
  const bad = [
    "import os as 5",
    "import os as x y",
    "import os,",
    "import os,, sys",
    "import os as",
    "import",
    "import * os",
    "import os path",
    "from os import x as 5",
    "from os import (x as * y)",
    "from os import * , x",
    "from os import path,",
    "from os import ()",
    "from os import (path",
    "from import x",
    "from * import x",
  ];
  for (const code of bad) {
    const r = await run("python", code);
    assert.ok(errOf(r), `受理されてしまった: ${code}`);
    assert.equal(kindOf(r), "SyntaxError", `SyntaxError でない: ${code} => ${errOf(r).message}`);
  }
  // 正当な形は従来どおり動く（未対応モジュールは未対応のまま正直に止まる）
  const ok1 = await run("python", "import math as m\nprint(m.sqrt(16))");
  assert.equal(errOf(ok1), null);
  assert.deepEqual(outs(ok1), ["4.0"]);
  const ok2 = await run("python", "from math import sqrt, pi\nprint(sqrt(16))");
  assert.equal(errOf(ok2), null);
  assert.deepEqual(outs(ok2), ["4.0"]);
  const ok3 = await run("python", "from os import (path,)\nprint(1)");
  assert.equal(errOf(ok3), null);
  assert.deepEqual(outs(ok3), ["1"]);
  const ok4 = await run("python", "import os, sys\nprint(1)");
  assert.equal(errOf(ok4), null);
  const ok5 = await run("python", "def f():\n    import math\n    return math.sqrt(4)\nprint(f())");
  assert.equal(errOf(ok5), null);
  assert.deepEqual(outs(ok5), ["2.0"]);
});

// ------------------------------------------------------------- R6-2 raise
test("XPARSE-R6-2 raise: from 原因以外の残りは SyntaxError で停止する", async () => {
  const bad = await run("python", "try:\n    raise ValueError('a')\nexcept ValueError:\n    raise ValueError('b') junk");
  assert.ok(errOf(bad));
  assert.equal(kindOf(bad), "SyntaxError");
  const bare = await run("python", "raise from x");
  assert.ok(errOf(bare));
  assert.equal(kindOf(bare), "SyntaxError");
  // 正当な from 形式は従来どおり（原因の連鎖はモデル化しない）
  const ok = await run("python", "try:\n    raise ValueError('a')\nexcept ValueError as e:\n    raise ValueError('b') from e");
  assert.ok(errOf(ok));
  assert.match(errOf(ok).message, /b/);
});

// ------------------------------------------------------------- R6-3 添字の星
test("XPARSE-R6-3 星付き添字はタプル添字として実 CPython と同じ結果になる", async () => {
  const hit = await run("python", "d = {(1, 2): 'hit'}\nprint(d[*[1, 2]])");
  assert.equal(errOf(hit), null);
  assert.deepEqual(outs(hit), ["hit"]);
  const hit2 = await run("python", "d = {(1, 2): 'hit'}\nprint(d[1, *[2]])");
  assert.equal(errOf(hit2), null);
  assert.deepEqual(outs(hit2), ["hit"]);
  // リストへのタプル添字は TypeError（SyntaxError ではない）
  const te = await run("python", "a = [10, 20]\nprint(a[*[1]])");
  assert.ok(errOf(te));
  assert.equal(kindOf(te), "TypeError");
  // スライス境界の星は SyntaxError のまま
  const se = await run("python", "a = [10, 20]\nprint(a[*[1]:2])");
  assert.ok(errOf(se));
  assert.equal(kindOf(se), "SyntaxError");
});

// ------------------------------------------------------------- R6-4 NFKC
test("XPARSE-R6-4 識別子は NFKC 正規化で同一判定される", async () => {
  const dec = await run("python", "e\u0301 = 5\nprint(é)");
  assert.equal(errOf(dec), null);
  assert.deepEqual(outs(dec), ["5"]);
  const fw = await run("python", "Ａ = 5\nprint(A)");
  assert.equal(errOf(fw), null);
  assert.deepEqual(outs(fw), ["5"]);
});

// ------------------------------------------------------------- R6-5 行端空白・文字ラベル・\f
test("XPARSE-R6-5 行端の Unicode 空白は文字を名指して SyntaxError で停止する", async () => {
  const nb = await run("python", "\u00A0x = 5\nprint(x)");
  assert.ok(errOf(nb));
  assert.equal(kindOf(nb), "SyntaxError");
  assert.match(errOf(nb).message, /U\+00A0/);
  const id = await run("python", "x = 5\u3000\nprint(x)");
  assert.ok(errOf(id));
  assert.match(errOf(id).message, /U\+3000/);
  // 文字列の中身とコメントの中の使用は従来どおり許される
  const inStr = await run("python", "x = 'a\u3000b'\nprint(x)");
  assert.equal(errOf(inStr), null);
  assert.deepEqual(outs(inStr), ["a\u3000b"]);
  const inComment = await run("python", "x = 5 # \u00A0 comment\nprint(x)");
  assert.equal(errOf(inComment), null);
  assert.deepEqual(outs(inComment), ["5"]);
});

test("XPARSE-R6-5 見えない文字の字句エラーはコードポイントを名指し、\\f は空白として受理する", async () => {
  const zwsp = await run("python", "x =\u200B5\nprint(x)");
  assert.ok(errOf(zwsp));
  assert.match(errOf(zwsp).message, /U\+200B/);
  const ff = await run("python", "x = 1\f + 2\nprint(x)");
  assert.equal(errOf(ff), null);
  assert.deepEqual(outs(ff), ["3"]);
});
