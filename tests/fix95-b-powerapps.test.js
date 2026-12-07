// B95 クラスタB 家族：Power Fx（R33-19 無限大のエラー化／R33-20 空文字列の
// Blank／R33-38 Text の Blank 伝播）＋ R33-22 PowerApps 表面。
// 根拠は Microsoft Learn「Understand errors in Power Fx」「Blank, Coalesce,
// IsBlank, and IsEmpty functions」および公式変更 3.21101（fref1 一次記録）。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const d = getDefinition("powerapps");
let activated = false;
const run = async (code) => {
  if (!activated) {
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
    activated = true;
  }
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const val = async (expr) => {
  const r = await run(`Set(r, ${expr})`);
  assert.equal(errOf(r), null, `${expr} => ${JSON.stringify(errOf(r))}`);
  assert.equal(r.paths.length, 1);
  return r.paths[0].model.variables.r;
};
const expectErr = async (expr, part) => {
  const r = await run(`Set(r, ${expr})`);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${expr}`);
  if (part) assert.ok(String(e.message).includes(part), `${expr} => ${e.message}`);
};

test("B95 R33-19: Power／^／Exp の無限大・定義域外はエラー値（IsError／IfError で捕捉可能）", async () => {
  await expectErr("Power(0, -1)", "エラー値");
  await expectErr("0 ^ -1", "エラー値");
  await expectErr("Exp(1000)", "エラー値");
  await expectErr("Power(10, 400)", "エラー値");
  await expectErr("(-1) ^ 0.5", "エラー値");
  assert.equal(await val("IsError(Power(0, -1))"), true);
  assert.equal(await val("IsError(0 ^ -1)"), true);
  assert.equal(await val("IsError(Exp(1000))"), true);
  assert.equal(await val("IfError(Power(0, -1), 999)"), 999);
  assert.equal(await val("IfError(Exp(1000), 999)"), 999);
});

test("B95 R33-19 保持: 正常範囲の Power／Exp／^ は従来どおり値を返す", async () => {
  assert.equal(await val("Power(2, 10)"), 1024);
  assert.equal(await val("2 ^ 10"), 1024);
  assert.equal(await val("Power(0, 0)"), 1);
  assert.equal(await val("Exp(1)"), Math.E);
  assert.ok(Number.isFinite(await val("Exp(709)")));
  await expectErr("Power(-1, 0.5)", "エラー値"); // 定義域エラーは従来どおり
});

test("B95 R33-20: DateValue／DateTimeValue／TimeValue の \"\" は Blank", async () => {
  assert.equal(await val('DateValue("")'), null);
  assert.equal(await val('DateTimeValue("")'), null);
  assert.equal(await val('TimeValue("")'), null);
  assert.equal(await val('IsBlank(DateValue(""))'), true);
  assert.equal(await val('DateValue("", "en-US")'), null);
});

test("B95 R33-20 保持: Blank() 入力は Blank、不正文字列はエラー、正当な日時は従来どおり", async () => {
  assert.equal(await val("DateValue(Blank())"), null);
  assert.equal(await val("TimeValue(Blank())"), null);
  await expectErr('DateValue("not-a-date")', "解釈できません");
  await expectErr('DateTimeValue("not-a-date")', "解釈できません");
  assert.equal(await val('DateValue("2024-01-15")'), "2024-01-15");
  assert.equal(await val('TimeValue("13:45:00")'), "13:45:00");
});

test("B95 R33-38: Text(Blank()) は Blank を返す（書式なし）", async () => {
  assert.equal(await val("Text(Blank())"), null);
  assert.equal(await val("Text(Blank()) = Blank()"), true);
  assert.equal(await val("IsBlank(Text(Blank()))"), true);
  assert.equal(await val("Len(Text(Blank()))"), 0);
  assert.equal(await val('Coalesce(Text(Blank()), "fb")'), "fb"); // 公式仕様どおり（欠陥ではない）
  assert.equal(await val("Text(123)"), "123");
});

test("B95 R33-38 保持: 書式指定つき Text(Blank(), 書式) は Blank を 0 として整形（R7-116 SDK 実測の既存規則）", async () => {
  assert.equal(await val('Text(Blank(), "0")'), "0");
  assert.equal(await val('Text(Blank(), "0.00")'), "0.00");
});

test("B95 R33-22 PowerApps表面: 定義済み非関数変数の呼び出しは「関数ではありません」", async () => {
  const r = await run("Set(x, 1); x()");
  const e = errOf(r);
  assert.ok(e, "受理されてしまった");
  assert.ok(String(e.message).includes("関数ではありません"), String(e.message));
  assert.ok(!String(e.message).includes("対応していません"), String(e.message));
});

test("B95 R33-22 PowerApps表面 保持: 未知の関数名は従来どおり未対応文言", async () => {
  const r = await run("Set(r, Nosuchfn123(1))");
  const e = errOf(r);
  assert.ok(e, "受理されてしまった");
  assert.ok(String(e.message).includes("対応していません"), String(e.message));
});
