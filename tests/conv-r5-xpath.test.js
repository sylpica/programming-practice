// 収束判定ラウンド第4試行 XPATH レーン（C群＋N-01）の回帰テスト。
// 欠陥 XPATH-1：core/conditions.js が私有の PracticeError を使っていたため、
// refineCondition の正当な停止理由（未対応）が core/script.js の
// toLearnerError の instanceof をすり抜け、汎用文言「処理中に予期しない
// エラーが発生しました」に化けていた（停止原因の虚偽表示）。クラスを
// core/contract.js へ集約して是正。本ファイルはその再発防止と、C-01／
// C-02／C-04／C-05／C-06／C-14／C-16／N-01 の実測固定を兼ねる。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { getDefinition, definitions, advancedOnlyDefinitions } from "../js/types/registry.js";

const run = async (id, code, model, limits) => {
  const d = getDefinition(id);
  return d.simulate(code, structuredClone(model || d.model.defaults), limits);
};
const js = (code, limits) => run("javascript", code, null, limits);

// ---------- XPATH-1 回帰：未確定条件の停止理由が汎用文言に化けない ----------
test("XPATH-1: DNF 組み合わせ爆発は「複雑すぎます（未対応）」で止まる", async () => {
  const decls = Array.from(
    { length: 10 },
    (_, i) => `const b${i} = prompt("b${i}") === "y";`,
  ).join("\n");
  const cond = Array.from(
    { length: 5 },
    (_, i) => `(b${2 * i} || b${2 * i + 1})`,
  ).join(" && ");
  const r = await js(`${decls}\nlet y = 0; if (${cond}) { y = 1; } else { y = 2; }`);
  const err = r.error || (r.paths || [])[0]?.error;
  assert.ok(err, "エラーとして停止すること");
  assert.equal(err.message, "未確定条件の組み合わせが複雑すぎます");
  assert.equal(err.category, "未対応");
});

test("XPATH-1: 複数の未確定値・非線形式の比較は名指しの未対応で止まる", async () => {
  for (const cond of ["a + b > 10", "a * a > 10", "a - b > 10"]) {
    const code = `const a = Number(prompt("a")); const b = Number(prompt("b")); let y = 0; if (${cond}) { y = 1; } else { y = 2; }`;
    const r = await js(code);
    const err = r.error || (r.paths || [])[0]?.error;
    assert.ok(err, cond);
    assert.equal(
      err.message,
      "複数の未確定値・非線形式を組み合わせた比較は未対応です",
      cond,
    );
    assert.equal(err.category, "未対応", cond);
    assert.ok(
      (r.paths || []).every((p) => !p.vars || p.vars.y === 0),
      cond + "：分岐したことにしてはいけない",
    );
  }
  // 対照：線形の拡大（a * 2）は従来どおり2パスに分岐する。
  const r = await js(
    'const a = Number(prompt("a")); let y = 0; if (a * 2 > 10) { y = 1; } else { y = 2; }',
  );
  assert.equal(r.paths.length, 2);
  assert.deepEqual(
    r.paths.map((p) => p.vars.y).sort(),
    [1, 2],
  );
});

// ---------- C-01：パス上限の機構（探索予算を外して上限そのものを測る） ----------
test("C-01: パス数の上限はちょうど2000で告知つきに止まる", async () => {
  const ifs = Array.from(
    { length: 11 },
    (_, i) => `if (prompt("q${i}") === "y") { z = 1; }`,
  ).join("\n");
  const r = await js("let z = 0;\n" + ifs, {
    operations: 100000000,
    milliseconds: 120000,
  });
  assert.equal(r.paths.length, 2000);
  assert.equal(r.truncated, true);
  assert.ok((r.reasons || []).some((x) => x.includes("パス数")));
  const vis = new Set(
    r.paths.map((p) => JSON.stringify({ t: p.trace, o: p.outputs, g: p.groups })),
  );
  assert.equal(vis.size, 2000, "利用者から見て重複するパスがないこと");
});

// ---------- C-02：条件ラベルと分岐の効果・剪定の独立導出 ----------
test("C-02: 条件ラベルと最終状態が一致し、不可能な分岐は剪定される", async () => {
  const r = await js(
    'const x = prompt("x"); let y = 0; if (x > 0) { y = 1; } else { y = 2; }',
  );
  assert.equal(r.paths.length, 2);
  for (const p of r.paths) {
    const yes = (p.trace || []).some((t) => t.text.includes("条件が成立する場合"));
    const no = (p.trace || []).some((t) => t.text.includes("条件が成立しない場合"));
    assert.notEqual(yes, no);
    assert.equal(p.vars.y, yes ? 1 : 2);
  }
  const nested = await js(
    'const x = prompt("x"); let y = 0; if (x > 0) { if (x > 5) { y = 1; } else { y = 2; } } else { y = 3; }',
  );
  assert.deepEqual(
    nested.paths.map((p) => p.vars.y).sort(),
    [1, 2, 3],
  );
  const contra = await js(
    'const x = prompt("x"); let y = 0; if (x > 0) { if (x < -1) { y = 1; } else { y = 2; } } else { y = 3; }',
  );
  assert.deepEqual(
    contra.paths.map((p) => p.vars.y).sort(),
    [2, 3],
  );
});

// ---------- C-04／C-05／C-06：打ち切りと上限の告知 ----------
test("C-05: ループ上限の告知はループ形式によらず limit として一貫する", async () => {
  for (const code of [
    "let i = 0; while (true) { i = i + 1; }",
    "for (let i = 0; ; i++) { }",
    "let i = 0; do { i = i + 1; } while (true);",
    "let c = 0; for (let i = 0; i < 150; i++) { c = c + 1; }",
  ]) {
    const r = await js(code);
    const p = (r.paths || [])[0];
    assert.ok(p, code);
    assert.ok(
      (p.trace || []).some((t) => t.kind === "limit"),
      code + "：limit の手順がない",
    );
    assert.equal(r.truncated, true, code);
    assert.ok((r.reasons || []).length > 0, code);
  }
});

test("C-05: 無限ループは他エンジンでも上限の告知つきで止まる", async () => {
  const cases = [
    ["vba", "x = 0\nDo While True\nx = x + 1\nLoop"],
    ["python", "x = 0\nwhile True:\n    x = x + 1"],
    ["r", "x <- 0\nwhile (TRUE) { x <- x + 1 }"],
    ["csharp", "int x = 0; while (true) { x = x + 1; }"],
    ["powershell", "$x = 0; while ($true) { $x = $x + 1 }"],
    ["pseudo", "整数型: x\nx ← 0\nwhile (true)\n  x ← x ＋ 1\nendwhile"],
  ];
  for (const [id, code] of cases) {
    const r = await run(id, code);
    const p = (r.paths || [])[0];
    assert.ok(p, id);
    assert.equal(r.truncated, true, id);
    assert.ok(
      (p.trace || []).some((t) => t.kind === "limit"),
      id + "：limit の手順がない",
    );
  }
});

test("C-04/C-06: 手順数上限と入れ子深さ上限は告知つきで止まる", async () => {
  const many = await js(Array.from({ length: 700 }, () => "0;").join("\n"));
  assert.equal(many.truncated, true);
  assert.ok(
    ((many.paths || [])[0]?.trace || []).some((t) => t.kind === "limit"),
  );
  const deep = await js("{".repeat(70) + "let x = 1;" + "}".repeat(70));
  assert.equal(deep.truncated, true);
  assert.ok((deep.reasons || []).some((x) => x.includes("深さ")));
  const parens = await js(
    "let x = " + "(".repeat(3000) + "1" + ")".repeat(3000) + ";",
  );
  assert.ok(
    parens.error || (parens.paths || []).some((p) => p.error),
    "深い式は正直なエラーで止まること",
  );
});

// ---------- C-14：分岐間の状態分離と再実行の安定性 ----------
test("C-14: 一方の分岐の変更は他方の最終状態へ漏れない", async () => {
  const r = await js(
    'const a = [1, 2]; const o = { v: 1 }; const x = prompt("x"); if (x === "y") { a[0] = 99; o.v = 99; }',
  );
  assert.equal(r.paths.length, 2);
  const finals = r.paths.map((p) => [p.vars.a[0], p.vars.o.v]);
  assert.ok(finals.some(([a, v]) => a === 99 && v === 99));
  assert.ok(finals.some(([a, v]) => a === 1 && v === 1));
});

test("C-14: 全テンプレートは二重実行で決定的で、重複パスがない", async () => {
  const ser = (r) =>
    JSON.stringify(
      (r.paths || []).map((p) => ({
        t: p.trace,
        o: p.outputs,
        g: p.groups,
        e: p.error,
        d: p.domains,
      })),
    );
  for (const d of [...definitions, ...advancedOnlyDefinitions])
    for (const t of d.templates || []) {
      const r1 = await d.simulate(t.code, structuredClone(d.model.defaults));
      const r2 = await d.simulate(t.code, structuredClone(d.model.defaults));
      assert.equal(ser(r1), ser(r2), `${d.id}/${t.id}：二重実行で結果が変わる`);
      const vis = new Set(
        (r1.paths || []).map((p) =>
          JSON.stringify({ t: p.trace, o: p.outputs, g: p.groups, d: p.domains }),
        ),
      );
      assert.equal(
        vis.size,
        (r1.paths || []).length,
        `${d.id}/${t.id}：重複パスがある`,
      );
      if (r1.truncated)
        assert.ok(
          (r1.reasons || []).length > 0,
          `${d.id}/${t.id}：打ち切りに理由がない`,
        );
    }
});

// ---------- C-16：パスソート3種（出荷コードから抽出して検証） ----------
test("C-16: パスソート3種は正確で入力順に依らず安定する", () => {
  const src = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const fnText = src.slice(src.indexOf("function sortPaths()"));
  const m = fnText.match(/paths\.sort\((\(a, b\) =>[\s\S]*?),\n\s*\);/);
  assert.ok(m, "app.js から比較関数を抽出できること");
  const make = (mode) => new Function("mode", "return " + m[1] + ";")(mode);
  const paths = [
    { id: 0, trace: [1, 2, 3] },
    { id: 1, trace: [1] },
    { id: 2, trace: [1, 2, 3] },
    { id: 3, trace: [1, 2] },
    { id: 4, trace: [1] },
  ];
  const ids = (a) => a.map((p) => p.id).join(",");
  const expected = { original: "0,1,2,3,4", long: "0,2,3,1,4", short: "1,4,3,0,2" };
  for (const mode of ["original", "long", "short"]) {
    assert.equal(ids([...paths].sort(make(mode))), expected[mode], mode);
    const shuffled = [paths[3], paths[0], paths[4], paths[1], paths[2]];
    assert.equal(ids([...shuffled].sort(make(mode))), expected[mode], mode + "（順列不変）");
  }
});

// ---------- N-01：ナレーションの正確性 ----------
test("N-01: 代入・宣言・ループ回数・後置式・分岐方向の説明が実際の変化と一致する", async () => {
  let p = (await js("let x = 5; x = x + 3;")).paths[0];
  assert.ok((p.trace || []).some((t) => t.text === "x に 8 を代入します"));
  assert.equal(p.vars.x, 8);

  p = (await js("let a = 1, b = 2;")).paths[0];
  assert.ok(
    (p.trace || []).some((t) => t.text.includes("a：1") && t.text.includes("b：2")),
  );

  p = (await js("let c = 0; for (let i = 0; i < 3; i++) { c = c + 1; }")).paths[0];
  assert.ok((p.trace || []).some((t) => t.text === "3回実行してループを終了します"));
  assert.equal(p.vars.c, 3);
  assert.deepEqual(
    (p.trace || []).filter((t) => /^繰り返し \d+回目$/.test(t.text)).map((t) => t.text),
    ["繰り返し 1回目", "繰り返し 2回目", "繰り返し 3回目"],
  );

  p = (await js("let i = 0; while (i < 4) { i = i + 1; }")).paths[0];
  assert.ok((p.trace || []).some((t) => t.text === "4回実行してループを終了します"));
  p = (await js("let i = 0; do { i = i + 1; } while (i < 0);")).paths[0];
  assert.ok((p.trace || []).some((t) => t.text === "1回実行してループを終了します"));

  p = (await js("let x = 1; x++;")).paths[0];
  assert.ok((p.trace || []).some((t) => t.text.includes("変更前の 1")));
  assert.equal(p.vars.x, 2);

  p = (await js("let x = 0; if (2 > 1) { x = 1; } else { x = 2; }")).paths[0];
  assert.ok((p.trace || []).some((t) => t.text === "条件が成立します"));
  assert.equal(p.vars.x, 1);
  p = (await js("let x = 0; if (1 > 2) { x = 1; } else { x = 2; }")).paths[0];
  assert.ok((p.trace || []).some((t) => t.text === "条件が成立しません"));
  assert.equal(p.vars.x, 2);
});
