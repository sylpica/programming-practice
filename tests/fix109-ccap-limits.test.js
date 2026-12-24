// バッチ109 ccap レーン回帰テスト（RG-1520 項目1 形(a)・形(b) ＋
// 精度残余 bparser 2件 UC-CFAM-CS-R33-01／UC-XPARSE-B-R33-02）。
// 是正内容:
// - ソース長上限（LIMITS.source=100,000）は変換前の生入力に適用する。
//   変換で除去されるディレクティブ行（C／C++ の #include、C# の
//   using、AutoHotkey の #Requires）の反復で上限を回避できない。
// - 先頭 # の巨大単一行では上限エラーが先に返り、エラーメッセージへ
//   入力行全体が埋め込まれない。上限内でもディレクティブ名は
//   切り詰められ、メッセージは有界。
// - C# 定数整数式の暗黙変換はコンパイル時診断（CS0266／CS0031）。
// - C# 空添字 a[] は CS0022 ではなく CS0443（読み取り）／CS1001
//   （代入対象）。a[0,1] の CS0022 は実 csc と一致するため不変。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definitions, advancedOnlyDefinitions, getDefinition } from "../js/types/registry.js";

const all = [...definitions, ...advancedOnlyDefinitions];
const get = (id) => all.find((d) => d.id === id);
const topMsg = (r) => String(r?.error?.message || r?.fatal?.message || "");
const isLimit = (r) => /100000/.test(topMsg(r)) && /文字以内/.test(topMsg(r));
const allErrs = (r) =>
  [r?.error, ...(r?.paths || []).map((p) => p.error)]
    .filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category || ""}:${e.message || ""}`));

async function baseTpl(d) {
  for (const t of d.templates || []) {
    if (!t.code) continue;
    try {
      const r = await d.simulate(t.code, structuredClone(t.model || d.model?.defaults || {}));
      if (r && !r.error && !r.fatal) return t;
    } catch {}
  }
  return null;
}

// ---- 形(a): ディレクティブ行反復による上限回避の禁止（4種別）
const directivePads = {
  c: "#include <stdio.h>\n",
  cpp: "#include <iostream>\n",
  csharp: "using System;\n",
  autohotkey: "#Requires AutoHotkey v2\n",
};
for (const [id, pad] of Object.entries(directivePads)) {
  test(`fix109 形(a) ${id}: ディレクティブ反復の生入力150k超は上限エラー`, async () => {
    const d = get(id);
    const t = await baseTpl(d);
    assert.ok(t, "base template");
    const reps = Math.ceil((150000 - t.code.length) / pad.length);
    const code = pad.repeat(reps) + t.code;
    assert.ok(code.length > 100000);
    const r = await d.simulate(code, structuredClone(t.model || d.model?.defaults || {}));
    assert.ok(isLimit(r), `expected limit error, got: ${topMsg(r)}`);
    assert.equal(r.paths?.length ?? 0, 0);
  });
  test(`fix109 境界 ${id}: ディレクティブ込み生入力ちょうど100,000字は通常実行・100,001字は上限`, async () => {
    const d = get(id);
    const t = await baseTpl(d);
    assert.ok(t, "base template");
    const build = (target) => {
      let code = "";
      while (code.length + pad.length + t.code.length <= target) code += pad;
      code += t.code;
      if (code.length < target) code += " ".repeat(target - code.length);
      return code;
    };
    const model = () => structuredClone(t.model || d.model?.defaults || {});
    const rOk = await d.simulate(build(100000), model());
    assert.ok(!isLimit(rOk), `100000 must not be limit: ${topMsg(rOk)}`);
    const rOver = await d.simulate(build(100001), model());
    assert.ok(isLimit(rOver), `100001 must be limit: ${topMsg(rOver)}`);
  });
}

// ---- 全17種別: 末尾空白水増しの境界（生入力 100,000 通常／100,001 上限）
for (const d of all) {
  test(`fix109 境界 ${d.id}: 生入力100,000字は上限でなく100,001字は上限エラー`, async () => {
    const t = await baseTpl(d);
    assert.ok(t, "base template");
    const model = () => structuredClone(t.model || d.model?.defaults || {});
    const at = async (target) => {
      const code = t.code + " ".repeat(Math.max(0, target - t.code.length));
      return d.simulate(code, model());
    };
    assert.ok(!isLimit(await at(100000)), "100000 must not be limit");
    assert.ok(isLimit(await at(100001)), "100001 must be limit");
  });
}

// ---- 形(b): 先頭 # の150,001字単一行は上限エラーが先に返り有界
for (const id of ["c", "cpp", "csharp"]) {
  test(`fix109 形(b) ${id}: 先頭#の150,001字単一行は上限エラーで結果が有界`, async () => {
    const d = get(id);
    const giant = "#" + "a".repeat(150000);
    const r = await d.simulate(giant, structuredClone(d.model.defaults));
    assert.ok(isLimit(r), `expected limit, got: ${topMsg(r)}`);
    assert.ok(Buffer.byteLength(JSON.stringify(r)) < 1000, "result must be bounded");
    assert.ok(!topMsg(r).includes(giant), "message must not embed the input line");
  });
  test(`fix109 形(b)補助 ${id}: 上限内の巨大ディレクティブ名は切り詰められ有界`, async () => {
    const d = get(id);
    const line = "#" + "a".repeat(99999); // ちょうど100,000字（上限内）
    const r = await d.simulate(line, structuredClone(d.model.defaults));
    assert.ok(!isLimit(r), "at-limit input must not be limit error");
    assert.ok(topMsg(r).length < 1000, `message must be bounded, got ${topMsg(r).length}`);
    assert.ok(!topMsg(r).includes(line), "message must not embed the input line");
  });
}

// ---- UC-CFAM-CS-R33-01: 定数変換のコンパイル時診断
const cs = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
async function csErrs(body) {
  const d = getDefinition("csharp");
  const r = await d.simulate(cs(body), structuredClone(d.model.defaults));
  return { errs: allErrs(r), outs: (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text)) };
}
test("fix109 UC01: int x = 2147483648; は CS0266（コンパイル時）", async () => {
  const { errs } = await csErrs("int x = 2147483648; Console.WriteLine(x);");
  assert.ok(errs.some((e) => e.startsWith("CompileError:") && e.includes("CS0266")), JSON.stringify(errs));
  assert.ok(!errs.some((e) => e.includes("OverflowException")), JSON.stringify(errs));
});
test("fix109 UC01: 代入形 x = 2147483648; も CS0266", async () => {
  const { errs } = await csErrs("int x = 0; x = 2147483648;");
  assert.ok(errs.some((e) => e.includes("CS0266")), JSON.stringify(errs));
});
test("fix109 UC01: uint 定数の範囲内でも符号付き型への暗黙変換は CS0266（int x = 5u;）", async () => {
  const { errs } = await csErrs("int x = 5u; Console.WriteLine(x);");
  assert.ok(errs.some((e) => e.startsWith("CompileError:") && e.includes("CS0266")), JSON.stringify(errs));
});
test("fix109 UC01: int 定数の範囲外（short/byte/uint）は既存の意図的ピンにより OverflowException を維持", async () => {
  // 実 csc は CS0031 だが、ローカル宣言形の文言はバッチ2／バッチ79の
  // 意図的な決定として muse-fix-batch2-cfamily.test.js に固定されて
  // いるため、本バッチでは変更しない（報告書で統括裁定を求める）。
  for (const body of ["short x = 40000;", "byte x = 300;", "byte x = 100 + 200;", "uint x = -1;"]) {
    const { errs } = await csErrs(body);
    assert.ok(errs.some((e) => e.startsWith("OverflowException:")), `${body} -> ${JSON.stringify(errs)}`);
  }
});
test("fix109 UC01: 正当な定数変換は壊さない（uint/long/var相当・範囲内）", async () => {
  const ok = [
    ["uint x = 2147483648; Console.WriteLine(x);", "2147483648"],
    ["long x = 2147483648; Console.WriteLine(x);", "2147483648"],
    ["long x = 5u; Console.WriteLine(x);", "5"],
    ["byte x = 200; Console.WriteLine(x);", "200"],
    ["short x = 30000; Console.WriteLine(x);", "30000"],
    ["uint x = 4294967295; Console.WriteLine(x);", "4294967295"],
    ["Console.WriteLine(2147483648);", "2147483648"],
  ];
  for (const [body, want] of ok) {
    const { errs, outs } = await csErrs(body);
    assert.deepEqual(errs, [], `${body} -> ${JSON.stringify(errs)}`);
    assert.deepEqual(outs, [want], body);
  }
});
test("fix109 UC01: 明示キャストの CS0221 は不変", async () => {
  const { errs } = await csErrs("int x = (int)2147483648L;");
  assert.ok(errs.some((e) => e.includes("CS0221")), JSON.stringify(errs));
});

// ---- UC-XPARSE-B-R33-02: 空添字の切り分け
test("fix109 UC02: 空添字 a[] の読み取りは CS0443", async () => {
  const { errs } = await csErrs("int[] a = {1,2}; Console.WriteLine(a[]);");
  assert.ok(errs.some((e) => e.startsWith("CompileError:") && e.includes("CS0443")), JSON.stringify(errs));
  assert.ok(!errs.some((e) => e.includes("CS0022")), JSON.stringify(errs));
});
test("fix109 UC02: 空添字の代入対象は CS1001", async () => {
  const { errs } = await csErrs("int[] a = {1,2}; a[] = 5;");
  assert.ok(errs.some((e) => e.includes("CS1001")), JSON.stringify(errs));
});
test("fix109 UC02: 文字列の空添字 s[] も CS0443", async () => {
  const { errs } = await csErrs('string s = "abc"; Console.WriteLine(s[]);');
  assert.ok(errs.some((e) => e.includes("CS0443")), JSON.stringify(errs));
});
test("fix109 UC02: a[0,1] の CS0022 は実 csc と一致するため不変", async () => {
  const { errs } = await csErrs("int[] a = {1,2}; Console.WriteLine(a[0,1]);");
  assert.ok(errs.some((e) => e.includes("CS0022")), JSON.stringify(errs));
});
test("fix109 UC02: 通常の添字読み書きは壊さない", async () => {
  const { errs, outs } = await csErrs("int[] a = {1,2}; a[0] = 9; Console.WriteLine(a[0]); Console.WriteLine(a[1]);");
  assert.deepEqual(errs, [], JSON.stringify(errs));
  assert.deepEqual(outs, ["9", "2"]);
});
