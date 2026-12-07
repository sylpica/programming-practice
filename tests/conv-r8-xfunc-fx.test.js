/* CONV-R8-XFUNC-FX（収束判定ラウンド第7試行 XFUNC-FX レーン）の回帰テスト。
 *
 * 是正対象:
 * 1. Power Fx の Value／Decimal／Float が、Microsoft Learn
 *    （function-value）の例表が en-US で変換可能と明示する形——桁区切り
 *    のカンマ（"123,456"→123456）、先頭の通貨記号（"$12.34"→12.34）、
 *    真偽値（Value(true) = 1）——を「数値へ変換できません」と虚偽の
 *    理由で停止していた。Decimal／Float は構文にある任意の言語タグも
 *    受けなかった（基礎 Value は RA-58 で受理済み）。
 * 2. Power Fx の AddColumns が既存列と同名の列を無言で上書きし、
 *    RenameColumns が既存列への改名で値を消失させ、存在しない列の
 *    改名を無言で無作用にしていた（Learn function-table-shaping の
 *    契約違反＝無言のデータ破壊）。
 * 3. UI.Vision の停止文面に、条件置換用の一時識別子（__condition_N／
 *    __while_N）が漏れていた。学習者の書いた ${名前} の綴りに戻す。
 *
 * 固定する裁定（欠陥ではないことの記録）:
 * - WDL に isString／isArray 等は存在しない（公式リファレンスの is
 *   家族は isInt／isFloat のみ）。名前指しの停止は正直な文面。
 * - WDL の int(数値) は .NET Convert の偶数丸め（int(2.5) = 2、
 *   int(3.5) = 4）。int('3.9') は整数形式でないため変換できない。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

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

async function fxValue(d, expr) {
  const r = await d.simulate("Set(__r, " + expr + ")", structuredClone(d.model.defaults));
  assert.ok(!r.error, expr + ": " + JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, expr + ": " + JSON.stringify(r.paths[0].error));
  return r.paths[0].model.variables.__r;
}

async function fxError(d, expr) {
  const r = await d.simulate("Set(__r, " + expr + ")", structuredClone(d.model.defaults));
  const message = r.error?.message ?? r.paths?.[0]?.error?.message;
  assert.ok(message, expr + " は停止するはず");
  return message;
}

test("Power Fx: Value は Learn の例表どおりカンマ・通貨記号・真偽値を変換する", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'Value("123,456")'), 123456);
  assert.equal(await fxValue(d, 'Value("1,234.5")'), 1234.5);
  assert.equal(await fxValue(d, 'Value("$12.34")'), 12.34);
  assert.equal(await fxValue(d, 'Value("-$12.34")'), -12.34);
  assert.equal(await fxValue(d, "Value(true)"), 1);
  assert.equal(await fxValue(d, "Value(false)"), 0);
  // 通貨記号と % の併用は Learn が禁じるため変換できない
  assert.match(await fxError(d, 'Value("$12.34%")'), /数値へ変換できません/);
  // カンマの位置が不正なものは変換できない（先頭カンマ・小数部のカンマ）
  assert.match(await fxError(d, 'Value(",123")'), /数値へ変換できません/);
  assert.match(await fxError(d, 'Value("1.2,3")'), /数値へ変換できません/);
  // 従来の変換は保持（指数・百分率・空＝Blank）
  assert.equal(await fxValue(d, 'Value("1e3")'), 1000);
  assert.equal(await fxValue(d, 'Value("10%")'), 0.1);
  assert.equal(await fxValue(d, 'Value("")'), null);
});

test("Power Fx: Decimal／Float も同じ変換範囲と言語タグを受け入れる", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'Decimal("1,234")'), 1234);
  assert.equal(await fxValue(d, 'Float("$1,234.5")'), 1234.5);
  assert.equal(await fxValue(d, "Decimal(true)"), 1);
  assert.equal(await fxValue(d, 'Decimal("1.5", "en-US")'), 1.5);
  assert.equal(await fxValue(d, 'Float("1.5", "en-US")'), 1.5);
  assert.match(
    await fxError(d, 'Decimal("1.5", "fr-FR")'),
    /言語タグは未対応です.*fr-FR/,
  );
});

test("Power Fx: AddColumns は既存列と同名の追加を名前を挙げて止める", async () => {
  const { definition: d } = await activate("powerapps");
  assert.match(
    await fxError(d, 'AddColumns(Table({N: 1}), "N", 99)'),
    /AddColumns：列 "N" は既に存在します/,
  );
  // スカラー行のスキーマは Value 列
  assert.match(
    await fxError(d, 'AddColumns([1, 2], "Value", 99)'),
    /AddColumns：列 "Value" は既に存在します/,
  );
  // 同じ呼び出しの中で追加した列同士の衝突も止める
  assert.match(
    await fxError(d, 'AddColumns(Table({N: 1}), "M", 2, "M", 3)'),
    /AddColumns：列 "M" は既に存在します/,
  );
  // 大小文字違いも同じ列として扱う
  assert.match(
    await fxError(d, 'AddColumns(Table({N: 1}), "n", 99)'),
    /AddColumns：列 "n" は既に存在します/,
  );
  // 正常な追加は従来どおり
  assert.deepEqual(await fxValue(d, 'AddColumns(Table({N: 1}), "M", N * 10)'), [
    { N: 1, M: 10 },
  ]);
  // 空テーブルはスキーマが無いため素通し（行が無く害がない）
  assert.deepEqual(await fxValue(d, 'AddColumns(Table(), "N", 1)'), []);
});

test("Power Fx: RenameColumns は契約違反を名前を挙げて止める", async () => {
  const { definition: d } = await activate("powerapps");
  // 既存列への改名（値の消失）を止める
  assert.match(
    await fxError(d, 'RenameColumns(Table({N: 1, M: 2}), "N", "M")'),
    /RenameColumns：列 "M" は既に存在します/,
  );
  // 存在しない列の改名（無言の無作用）を止める
  assert.match(
    await fxError(d, 'RenameColumns(Table({N: 1}), "X", "Y")'),
    /RenameColumns：列 "X" はテーブルにありません/,
  );
  // 交換（A→B, B→A）は CONV-R9-XFUNC-FX で改訂: 第7試行ではアプリの
  // 自己実測だけで「許す」と固定したが、Learn（function-table-shaping、
  // 2026-11-22 再取得）は「Each column name may appear only once in the
  // argument list as either an old column name or a new column name」と
  // 明記しており、交換では A・B が旧名・新名の両方に現れて規則違反に
  // なる。一次情報に基づき名指し停止へ改める（詳細は CONV-R9 報告書）。
  assert.match(
    await fxError(d, 'RenameColumns(Table({A: 1, B: 2}), "A", "B", "B", "A")'),
    /RenameColumns：列 "B" が引数リストに複数回現れています/,
  );
  // 正常な改名とスカラー行の Value 列の改名は従来どおり
  assert.deepEqual(await fxValue(d, 'RenameColumns(Table({N: 1}), "N", "X")'), [
    { X: 1 },
  ]);
  assert.deepEqual(await fxValue(d, 'RenameColumns([1, 2], "Value", "V")'), [
    { V: 1 },
    { V: 2 },
  ]);
});

function uvProgram(commands) {
  return JSON.stringify({ Name: "probe", Commands: commands });
}
const uvCmd = (command, target, value) => ({ Command: command, Target: target, Value: value ?? "" });

test("UI.Vision: 停止文面に一時識別子（__condition_N／__while_N）を出さない", async () => {
  const { definition: d } = await activate("uivision");
  const cases = [
    ["executeScript", [uvCmd("store", "5", "x"), uvCmd("executeScript", "return ${x}(1);", "y")]],
    ["executeScript_Sandbox", [uvCmd("store", "5", "x"), uvCmd("executeScript_Sandbox", "return ${x}(1);", "y")]],
    ["if", [uvCmd("store", "5", "x"), uvCmd("if", "${x}(1) > 0", ""), uvCmd("end", "", "")]],
    ["storeEval", [uvCmd("store", "5", "x"), uvCmd("storeEval", "${x}(1)", "y")]],
    ["while", [uvCmd("store", "5", "x"), uvCmd("while", "${x}(1) > 0", ""), uvCmd("end", "", "")]],
  ];
  for (const [label, commands] of cases) {
    const r = await d.simulate(uvProgram(commands), structuredClone(d.model.defaults));
    const message = r.error?.message ?? r.paths?.[0]?.error?.message;
    assert.ok(message, label + " は停止するはず");
    assert.match(message, /\$\{x\}/, label + ": " + message);
    assert.doesNotMatch(message, /__condition_|__while_/, label + ": " + message);
  }
  // 通常の未対応関数名は従来どおり名前を出す
  const r = await d.simulate(
    uvProgram([uvCmd("executeScript", "return foo(1);", "y")]),
    structuredClone(d.model.defaults),
  );
  assert.match(r.paths[0].error.message, /未対応です：foo/);
});

test("WDL: 存在しない is 家族は名前指しで止まり、int は .NET Convert の丸めに従う", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  const value = async (code) => {
    const r = await d.simulate(code, structuredClone(d.model.defaults));
    assert.ok(!r.error, JSON.stringify(r.error));
    assert.ok(!r.paths[0].error, JSON.stringify(r.paths[0].error));
    return r.paths[0].vars["結果"];
  };
  const error = async (code) => {
    const r = await d.simulate(code, structuredClone(d.model.defaults));
    const message = r.error?.message ?? r.paths?.[0]?.error?.message;
    assert.ok(message, code + " は停止するはず");
    return message;
  };
  // 公式リファレンスに isInt／isFloat しか無いことの固定
  assert.match(await error("isString('a')"), /関数は対応していません：isString/);
  assert.match(await error("isArray(createArray(1))"), /関数は対応していません：isArray/);
  // int の丸めは .NET Convert.ToInt32（偶数丸め）
  assert.equal(await value("int(2.5)"), 2);
  assert.equal(await value("int(3.5)"), 4);
  assert.equal(await value("int(3.9)"), 4);
  assert.equal(await value("int(-2.5)"), -2);
  // 文字列は整数形式のみ変換できる
  assert.match(await error("int('3.9')"), /整数へ変換できません/);
  assert.equal(await value("int('10')"), 10);
});
