/* CONV-R5-XFUNC（収束判定ラウンド第4試行 XFUNC レーン）の回帰テスト。
 *
 * 是正対象:
 * 1. WDL uriQuery が先頭の "?" を落としていた（Microsoft Learn の公式例は
 *    "?date=today" を返す）。実装と項目文面を一次情報に合わせた。
 * 2. Power Fx のリテラル単一列テーブル [1, 2, 3] の行スコープで Value が
 *    未定義だった（Sequence／Split の行は {Value} レコードなのに、リテラル
 *    行だけ素のスカラーで、Sum([1,2,3], Value) が「未定義の名前」で停止
 *    していた）。rowEval でスカラー行も Value 列レコードとして扱う。
 * 3. Power Fx Distinct の重複排除が文字列の大小を区別していた（エンジン
 *    自身の等価規則 fxEqual＝大小不区別と不整合）。キー生成で大小を畳む。
 * 4. UI.Vision のリファレンス例17件＋関連例が、既定モデルに無い要素・
 *    ダイアログ・CSV を前提にしていて既定モデルで実行時エラーになった。
 *    既定モデルにテスト用要素・CSV を追加し、ダイアログ例6件＋
 *    answerOnNextPrompt 例のクリック先を専用ボタンへ、assertChecked／
 *    verifyChecked 例に check を前置した。
 * 5. CloudFormation AWS::MediaLive::Channel の説明文で、実在する2型
 *    CmafIngestOutputSettings／FrameCaptureOutputSettings が存在しない
 *    合体名 CmafIngestFrameCaptureOutputSettings に統合されていた
 *    （公式リソース仕様 JSON との全件照合で検出）。文面を是正した。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { referenceAdvanced as cfnPart1 } from "../js/types/cloudformation/reference-advanced-part1.js";

async function activate(id) {
  const definition = getDefinition(id);
  const loaded = await loadAdvanced(definition);
  const merged = mergeCatalog(
    { reference: definition.reference, templates: definition.templates, glossary: definition.glossary || [] },
    loaded,
  );
  definition.__catalogReference = merged.reference;
  const engineModule = loaded.engineModule;
  if (engineModule && typeof engineModule.applyAdvancedEngine === "function") {
    const hooked = engineModule.applyAdvancedEngine(definition, merged);
    if (hooked && hooked !== definition) {
      if (typeof hooked.scan === "function") definition.scan = hooked.scan;
      if (typeof hooked.simulate === "function") definition.simulate = hooked.simulate;
    }
  }
  return { definition, merged };
}

test("WDL uriQuery は先頭の ? を含む（Learn 公式例）", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  const value = async (code) => {
    const r = await d.simulate(code, structuredClone(d.model.defaults));
    assert.ok(!r.error, JSON.stringify(r.error));
    assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
    return r.paths[0].vars["結果"];
  };
  assert.equal(
    await value("uriQuery('https://www.contoso.com/catalog/shownew.htm?date=today')"),
    "?date=today",
  );
  assert.equal(await value("uriQuery('https://example.com/path?q=1&r=2')"), "?q=1&r=2");
  assert.equal(await value("uriQuery('https://example.com/path')"), "");
});

test("Power Fx リテラル単一列テーブルの行スコープで Value が使える", async () => {
  const { definition: d } = await activate("powerapps");
  const val = async (expr) => {
    const r = await d.simulate("Set(__r, " + expr + ")", structuredClone(d.model.defaults));
    assert.ok(!r.error, expr + ": " + JSON.stringify(r.error));
    assert.ok(!r.paths[0].error, expr + ": " + JSON.stringify(r.paths[0].error));
    return r.paths[0].model.variables.__r;
  };
  assert.equal(await val("Sum([1, 2, 3], Value)"), 6);
  assert.equal(await val("Max([3, 9, 4], Value)"), 9);
  assert.equal(await val("CountRows(Filter([1, 2, 3], Value > 1))"), 2);
  assert.equal(await val("Sum([1, 2, 3], ThisRecord.Value)"), 6);
  assert.equal(await val("Concat(ForAll([1, 2, 3], Value * 2), Text(Value) & \",\")"), "2,4,6,");
  // 既存の行形式（Sequence／レコードテーブル）は不変
  assert.equal(await val("Sum(Sequence(4), Value)"), 10);
  assert.equal(await val("Sum(Table({a: 1}, {a: 2}), a)"), 3);
});

test("Power Fx Distinct は文字列の大小を区別しない（fxEqual と整合）", async () => {
  const { definition: d } = await activate("powerapps");
  const val = async (expr) => {
    const r = await d.simulate("Set(__r, " + expr + ")", structuredClone(d.model.defaults));
    assert.ok(!r.paths[0].error, expr + ": " + JSON.stringify(r.paths[0].error));
    return r.paths[0].model.variables.__r;
  };
  assert.equal(await val("CountRows(Distinct([\"a\", \"A\", \"b\"], Value))"), 2);
  assert.equal(await val("CountRows(Distinct([1, 1, 2], Value))"), 2);
});

test("UI.Vision リファレンス例が既定モデルで完走する（対象21件）", async () => {
  const { definition: d, merged } = await activate("uivision");
  const names = [
    "addSelection", "removeSelection", "assertAlert", "assertConfirmation", "assertPrompt",
    "assertChecked", "assertNOTChecked", "verifyChecked", "verifyNOTChecked",
    "verifyAlert", "verifyConfirmation", "verifyPrompt", "answerOnNextPrompt",
    "check", "uncheck", "clickAt", "csvRead", "csvReadArray",
    "dragAndDropToObject", "editContent", "select", "selectAndWait",
  ];
  for (const name of names) {
    const item = merged.reference.find((i) => i.name === name);
    assert.ok(item, name + " がカタログにありません");
    const r = await d.simulate(item.example, structuredClone(d.model.defaults));
    assert.ok(!r.error, name + ": " + JSON.stringify(r.error));
    assert.ok(!r.paths[0].error, name + ": " + JSON.stringify(r.paths[0].error));
  }
});

test("CloudFormation MediaLive::Channel の型名が公式仕様どおり分離されている", () => {
  const item = cfnPart1.find((i) => i.name === "AWS::MediaLive::Channel");
  assert.ok(item, "AWS::MediaLive::Channel が見つかりません");
  assert.ok(
    !item.description.includes("CmafIngestFrameCaptureOutputSettings"),
    "存在しない合体名が残っています",
  );
  assert.ok(item.description.includes("CmafIngestOutputSettings（CmafIngestOutputSettings）"));
  assert.ok(item.description.includes("FrameCaptureOutputSettings（FrameCaptureOutputSettings）"));
  assert.ok(item.description.includes("CmafIngestOutputSettings型のサブプロパティ（全1件）：NameModifier（String）"));
  assert.ok(item.description.includes("FrameCaptureOutputSettings型のサブプロパティ（全1件）：NameModifier（String）"));
});
