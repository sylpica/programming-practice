// B97 クラスタB 家族：C/C++ 定義済み変数呼び出し（F21-G05-03）、
// C# 既知型の存在しないメソッド（F21-XSEM-01）、UiVision 未確定
// オブジェクト表示（F21-DISP-UV）＋空 Target の真因（F21-UV-1）。
// オラクル：実 gcc/g++ 13.3、実 Roslyn csc 8.0.428（CS1061/CS0117）、
// UiVision 既存の宣言済みモデル（未確認停止の文言系）。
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
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const runLang = async (id, code) => {
  const d = await ready(id);
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const HEAD = "using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\nclass P{static void Main(){";
const runCs = (code) => runLang("csharp", HEAD + code + "}}");

test("B97 F21-G05-03: C/C++ の定義済み変数呼び出しは呼び出し不可が真因", async () => {
  for (const [id, frag] of [["c", "is not a function or function pointer"], ["cpp", "cannot be used as a function"]]) {
    const r = await runLang(id, "int main(){int x=1; x(); return 0;}");
    const e = errOf(r);
    assert.ok(e, id);
    assert.ok(String(e.message).includes("変数であり、関数として呼び出せません"), `${id} => ${e.message}`);
    assert.ok(String(e.message).includes(frag), `${id} => ${e.message}`);
    assert.ok(!String(e.message).includes("対応していません"), `${id} => ${e.message}`);
  }
  const r = await runLang("cpp", "#include <string>\nint main(){std::string s=\"a\"; s(); return 0;}");
  assert.ok(String(errOf(r)?.message).includes("関数として呼び出せません"), String(errOf(r)?.message));
  // 隣接：通常の変数利用は従来どおり受理
  const ok = await runLang("c", "int main(){int x=1; return x;}");
  assert.equal(errOf(ok), null, String(errOf(ok)?.message));
});

test("B97 F21-G05-03 保持: C# の CS0149 是正は不変", async () => {
  const r = await runCs("int x=1; x();");
  assert.ok(String(errOf(r)?.message).includes("CS0149"), String(errOf(r)?.message));
});

test("B97 F21-XSEM-01: 既知型の存在しないメソッドは CS1061／CS0117", async () => {
  for (const [code, codeName] of [
    ["string s=\"a\"; s.Foo123();", "CS1061"],
    ["List<int> l=new List<int>(); l.Foo123();", "CS1061"],
    ["int x=1; x.Foo123();", "CS1061"],
    ["StringBuilder sb=new StringBuilder(); sb.Foo123();", "CS1061"],
    ["double dd=Math.Foo123(1);", "CS0117"],
    ["Console.Foo123();", "CS0117"],
  ]) {
    const r = await runCs(code);
    const e = errOf(r);
    assert.ok(e, code);
    assert.ok(String(e.message).includes(codeName), `${code} => ${e.message}`);
    assert.ok(!String(e.message).includes("対応していません"), `${code} => ${e.message}`);
  }
  // 隣接保持：未知の自由関数は修正バッチ127 の T07 解消（限定キー版）
  // で未定義名提示へ変わった（ピンを付け替え。前提は実 csc の CS0103）。
  // 実在だが未収録のメソッド（Normalize）も汎用停止のまま、正常形は受理。
  let r = await runCs("Foo123();");
  assert.ok(String(errOf(r)?.message).includes("未定義の名前：Foo123"), String(errOf(r)?.message));
  r = await runCs("string s=\"a\"; s.Normalize();");
  assert.ok(String(errOf(r)?.message).includes("対応していません"), String(errOf(r)?.message));
  r = await runCs("string s=\"a\"; s.ToString(); Console.WriteLine(s);");
  assert.equal(errOf(r), null, String(errOf(r)?.message));
  // 隣接未確定形：未確定レシーバへの呼び出しは未確定のまま（CS1061 にしない）
  r = await runCs("string s=Console.ReadLine(); s.Foo123();");
  assert.equal(errOf(r), null, String(errOf(r)?.message));
});

// ---- UiVision ----
const UNK = { kind: "unknown", source: "vb" };
const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
const OPEN = cmd("open", "https://example.test/form");
async function runUiv(cmds) {
  const d = await ready("uivision");
  const m = structuredClone(d.model.defaults);
  const page = m.pages["https://example.test/form"];
  Object.assign(page.elements, {
    "id=country": { tag: "select", value: "", options: [{ label: "日本", value: "jp" }, { label: "アメリカ", value: "us" }] },
    "id=msg": { tag: "div", text: "処理が完了しました" },
    "id=name": { tag: "input", value: "" },
    "id=result": { tag: "div", text: "結果テキスト" },
  });
  m.csvs = { "data.csv": "a,b\n1,2" };
  return d.simulate(JSON.stringify({ Name: "m", Commands: cmds }), m);
}
const uivErr = (r) => r.error?.message ?? r.paths?.[0]?.error?.message ?? null;

test("B97 F21-DISP-UV: 未確定オブジェクトの [object Object] 漏出なし（4サイト＋11形）", async () => {
  const cases = [
    [OPEN, cmd("select", "id=country", UNK)],
    [OPEN, cmd("type", "id=name", UNK)],
    [OPEN, cmd("storeText", "id=result", UNK)],
    [OPEN, cmd("assertValue", "id=name", UNK)],
    [OPEN, cmd("addSelection", "id=country", UNK)],
    [OPEN, cmd("removeSelection", "id=country", UNK)],
    [OPEN, cmd("selectAndWait", "id=country", UNK)],
    [OPEN, cmd("csvReadArray", "data.csv", UNK)],
    [OPEN, cmd("store", "x", UNK)],
    [OPEN, cmd("storeEval", "1+1", UNK)],
    [OPEN, cmd("store", "v", "arr"), cmd("csvsaveArray", "arr", UNK)],
    [OPEN, cmd("sendKeys", "id=name", UNK)],
    [OPEN, cmd("clickAt", "id=msg", UNK)],
    [OPEN, cmd("verifyText", "id=msg", UNK)],
    [OPEN, cmd("dragAndDropToObject", "id=msg", UNK)],
    [OPEN, cmd("assert", UNK, "x")],
    [OPEN, cmd("csvsaveArray", UNK, "out.csv")],
  ];
  for (const cmds of cases) {
    const r = await runUiv(cmds);
    assert.ok(!JSON.stringify(r).includes("[object Object]"), `${cmds[1]?.Command} => ${uivErr(r)}`);
    assert.ok(!Object.keys(r.paths?.[0]?.vars ?? {}).includes("[object Object]"), cmds[1]?.Command);
  }
  // 正常形は従来どおり
  const ok = await runUiv([OPEN, cmd("select", "id=country", "label=日本")]);
  assert.equal(uivErr(ok), null, String(uivErr(ok)));
});

test("B97 F21-DISP-UV フィニッシャー: prompt の Target=未確定は未確認停止し dialog に漏出しない", async () => {
  const r = await runUiv([OPEN, cmd("prompt", UNK, "ans")]);
  assert.ok(String(uivErr(r)).includes("未確認：promptの質問文が確定していません"), String(uivErr(r)));
  assert.ok(!JSON.stringify(r).includes("[object Object]"));
  // 隣接保持：確定形は従来どおり dialog.text に質問文が入り、回答は未確定のまま
  const ok = await runUiv([OPEN, cmd("prompt", "名前は？@名無し", "ans")]);
  assert.equal(uivErr(ok), null, String(uivErr(ok)));
  assert.equal(ok.paths[0].model.dialog.text, "名前は？");
  assert.equal(ok.paths[0].vars.ans.kind, "unknown");
  // 隣接保持：Value=未確定は従来どおり保存先の未確認停止
  const rv = await runUiv([OPEN, cmd("prompt", "名前は？", UNK)]);
  assert.ok(String(uivErr(rv)).includes("未確認：promptの保存先が確定していません"), String(uivErr(rv)));
});

test("B97 F21-UV-1: assert／verify の空 Target は変数名未指定を名指す", async () => {
  for (const c of ["assert", "verify"]) {
    for (const t of ["", " "]) {
      const r = await runUiv([OPEN, cmd(c, t, "x")]);
      const text = JSON.stringify(r);
      assert.ok(text.includes("Targetが必要です：変数名が指定されていません"), `${c} '${t}' => ${uivErr(r)}`);
      assert.ok(!text.includes("変数がありません：\"") && !/変数がありません：\s/.test(text), `${c} '${t}'`);
    }
  }
  // 隣接保持：名前のある不存在変数は従来どおり名指し
  const r = await runUiv([OPEN, cmd("assert", "nosuchvar_xyz", "x")]);
  assert.ok(String(uivErr(r)).includes("変数がありません：nosuchvar_xyz"), String(uivErr(r)));
});
