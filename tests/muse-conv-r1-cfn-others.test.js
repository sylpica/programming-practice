// 収束判定ラウンド1（CFN／その他種別レーン）の回帰テスト。
// - CONV-R1-OTH-01: PowerShell Set-MarkdownOption のリファレンス例が
//   アプリ自身の検証で弾かれていた欠陥の是正を固定する。
// - E2 の開示範囲（Get-Culture の収録プロパティ8件、Get-PSCallStack は
//   Command のみ）が値の捏造なく守られていることを固定する。
// - Summarize の As 構文が fx 高度モード以外へ漏れていないことを固定する。
// - CFN: docsOnly 種別が台帳に載り、未収録種別だけに注記が付くことを固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { definition as psDef } from "../js/types/powershell/index.js";
import { applyAdvancedEngine as psApply } from "../js/types/powershell/advanced-engine.js";
import { definition as fxDef } from "../js/types/powerapps/index.js";
import { definition as jsDef } from "../js/types/javascript/index.js";
import {
  loadAdvanced,
  clearAdvancedCache,
} from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const errOf = (r) => r?.error || r?.paths?.[0]?.error || null;

/* ---------- CONV-R1-OTH-01: Set-MarkdownOption の例 ---------- */
test("CONV-R1-OTH-01: Set-MarkdownOption のリファレンス例がそのまま実行できる", async () => {
  clearAdvancedCache();
  const adv = await loadAdvanced(psDef);
  const merged = mergeCatalog(
    { reference: psDef.reference, templates: psDef.templates, glossary: psDef.glossary || [] },
    adv,
  );
  const item = merged.reference.find((r) => r.name === "Set-MarkdownOption");
  assert.ok(item, "前提: 合成カタログに Set-MarkdownOption がある");
  assert.equal(item.status, "supported");
  // 旧例は文字どおりの「ESC[32m」で、アプリ自身の値検証に一致しなかった。
  assert.ok(!item.example.includes("ESC["), "例に ESC 表記のリテラルを含めない");
  psApply(psDef);
  const run = (code) => psDef.simulate(code, structuredClone(psDef.model.defaults));
  const r = run(item.example);
  assert.equal(errOf(r), null, "例がエラーなく実行できる: " + item.example);
  const check = run(item.example + "\n(Get-MarkdownOption).Header1");
  assert.deepEqual(
    check.paths[0].outputs.map((o) => o.text),
    ["[32m]"],
    "例の設定がモデル内の表記 [32m] として保持される",
  );
});

/* ---------- E2 開示範囲の固定 ---------- */
test("CONV-R1-OTH-02: Get-Culture のオブジェクトは収録8プロパティのみで捏造値を持たない", () => {
  const run = (code) => psDef.simulate(code, structuredClone(psDef.model.defaults));
  const stream = (r) => r.paths[0].ps.streams[0];
  const c = stream(run("Get-Culture -Name ja-JP"))[0];
  assert.deepEqual(Object.keys(c.properties).sort(), [
    "DisplayName",
    "EnglishName",
    "IetfLanguageTag",
    "IsNeutralCulture",
    "Name",
    "NativeName",
    "ThreeLetterISOLanguageName",
    "TwoLetterISOLanguageName",
  ]);
  // 収録外（Parent／LCID）は値を作らず、PowerShell どおり $null 相当（無出力）。
  for (const prop of ["Parent", "LCID"]) {
    const r = run(`(Get-Culture -Name ja-JP).${prop}`);
    assert.equal(errOf(r), null);
    assert.deepEqual(r.paths[0].outputs.map((o) => o.text), [], prop);
  }
});

test("CONV-R1-OTH-03: Get-PSCallStack のフレームは Command のみを持ち内側から並ぶ", () => {
  const run = (code) => psDef.simulate(code, structuredClone(psDef.model.defaults));
  const stream = (r) => r.paths[0].ps.streams[0];
  // フレーム列は Command の射影で内側→外側の順を確認する。
  const r2 = run("function B { (Get-PSCallStack).Command }\nfunction A { B }\nA");
  assert.deepEqual(r2.paths[0].outputs.map((o) => o.text), ["B", "A", "<ScriptBlock>"]);
  const one = stream(run("Get-PSCallStack"));
  const frame = (Array.isArray(one[0]) ? one[0] : one)[0] ?? one[0];
  assert.deepEqual(Object.keys(frame.properties), ["Command"]);
  assert.equal(frame.properties.Command, "<ScriptBlock>");
});

/* ---------- Summarize の As 構文の漏れ防止 ---------- */
test("CONV-R1-OTH-04: 簡易モードでは Summarize が名前を挙げて停止する", async () => {
  // 高度化フックを適用していない基礎定義で実行する（簡易モード相当）。
  const r = await fxDef.simulate(
    "Set(r, Summarize(Table({A: 1, V: 10}), A, Sum(ThisGroup, V) As T))",
    structuredClone(fxDef.model.defaults),
  );
  assert.match(errOf(r)?.message ?? "", /Summarize/);
});

test("CONV-R1-OTH-05: JavaScript 方言では As 構文を受理しない", async () => {
  const r = await jsDef.simulate(
    "let r = Summarize([1], x As y);",
    structuredClone(jsDef.model.defaults),
  );
  assert.ok(errOf(r), "As を含む呼び出しは構文エラーになる");
});

/* ---------- CFN 台帳と docsOnly ---------- */
test("CONV-R1-OTH-06: docsOnly 種別は台帳に載り、未収録種別にだけ注記が付く", async () => {
  const def = getDefinition("cloudformation");
  clearAdvancedCache();
  const loaded = await loadAdvanced(def);
  const merged = mergeCatalog(
    { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
    loaded,
  );
  def.__catalogReference = merged.reference;
  const em = loaded?.engineModule;
  if (em?.applyAdvancedEngine) {
    const h = em.applyAdvancedEngine(def, merged);
    if (h && h !== def && typeof h.simulate === "function") def.simulate = h.simulate;
  }
  const tpl = (res) => JSON.stringify({ Resources: res });
  const run = (code) => def.simulate(code, structuredClone(def.model.defaults));
  const doc = await run(tpl({ P: { Type: "AWS::DeviceFarm::Project", Properties: { Name: "x" } } }));
  assert.equal(errOf(doc), null);
  assert.ok(!(doc.notes ?? []).length, "docsOnly 種別に未収録の注記が付かない");
  const fake = await run(tpl({ P: { Type: "AWS::Fake::Nope", Properties: {} } }));
  assert.equal(errOf(fake), null, "未収録種別はエラーにしない");
  assert.ok((fake.notes ?? []).some((n) => n.includes("AWS::Fake::Nope")), "未収録種別には注記が付く");
});
