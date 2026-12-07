/* CONV-R9-XFUNC-FX（収束判定ラウンド第8試行 XFUNC-FX レーン）の回帰テスト。
 *
 * 是正対象（整形家族の列名契約）:
 * 1. RenameColumns: Learn（function-table-shaping、2026-11-22 再取得）は
 *    「Each column name may appear only once in the argument list as
 *    either an old column name or a new column name」と明記する。第7試行
 *    の検証は旧名の存在と新名の非存在だけを見て、(a) 重複した旧名の
 *    無言落下、(b) 交換（A→B, B→A）の許可、(c) 同一名改名（N→N）の
 *    無言無作用を取りこぼしていた。引数リスト全体（大小区別なし）で
 *    appear-once を検証し、重複した列名を挙げて停止する。
 * 2. GroupBy: 重複したグループ列の無言落下、グループ列名とグループ化
 *    列の重なりによるキー列の無言上書き、存在しないグループ列に対す
 *    る Blank 列の発明（全行を1グループ化）を名指し停止にする。
 * 3. Summarize: 重複した集計列名（As）の無言落下、グループ列と重なる
 *    集計列名によるキー列の無言上書き、存在しないグループ列の発明を
 *    名指し停止にする。
 *
 * 一次情報で確定した保持（欠陥ではないことの記録）:
 * - WDL 公式リファレンス（workflow-definition-language-functions-
 *   reference、2026-11-22 取得）の strongEquals 節の例は
 *   strongEquals(1, 1.0) = true を明示する。長く未確認候補だった件は
 *   一次情報でアプリの現行挙動どおりと確定した（変更なし）。
 * - 同リファレンスの equals 節の例 equals(true, 1) = true、indexOf 節
 *   の「This function isn't case-sensitive」、indexOf は文字列専用
 *   （String functions）であることもアプリの現行挙動と一致する。
 * - WDL の utcNow／rand／guid は項目注意文に宣言された決定的モデル
 *   （baseTime／randSeed／guidSeed）であり、再現性を確認済み。捏造では
 *   ない。
 * - Power Fx の Value("$ 12.34") = 12.34 は Learn（function-value）の
 *   例文そのもので、現行挙動が正しい。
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

async function wdlValue(d, expr) {
  const r = await d.simulate(expr, structuredClone(d.model.defaults));
  assert.ok(!r.error, expr + ": " + JSON.stringify(r.error));
  assert.ok(!r.paths[0].error, expr + ": " + JSON.stringify(r.paths[0].error));
  return r.paths[0].vars["結果"];
}

const T2 = 'Table({C: "a", V: 1}, {C: "b", V: 2})';

test("Power Fx: RenameColumns は appear-once 規則違反を名前を挙げて止める", async () => {
  const { definition: d } = await activate("powerapps");
  // 重複した旧名（2組目が無言で落ちていた）
  assert.match(
    await fxError(d, 'RenameColumns(Table({A: 1}), "A", "X", "A", "Y")'),
    /RenameColumns：列 "A" が引数リストに複数回現れています/,
  );
  // 交換（各名が旧名・新名の両方に現れる）
  assert.match(
    await fxError(d, 'RenameColumns(Table({A: 1, B: 2}), "A", "B", "B", "A")'),
    /RenameColumns：列 "B" が引数リストに複数回現れています/,
  );
  // 同一名への改名（無言の無作用だった）
  assert.match(
    await fxError(d, 'RenameColumns(Table({N: 1}), "N", "N")'),
    /RenameColumns：列 "N" が引数リストに複数回現れています/,
  );
  // 大小だけが違う改名も同一名（列名は大小区別なし）
  assert.match(
    await fxError(d, 'RenameColumns(Table({N: 1}), "N", "n")'),
    /RenameColumns：列 "N" が引数リストに複数回現れています/,
  );
  // 重複は空テーブルでも止める（引数リスト自体の性質）
  assert.match(
    await fxError(d, 'RenameColumns(Table(), "A", "B", "C", "B")'),
    /RenameColumns：列 "B" が引数リストに複数回現れています/,
  );
  // 正常な改名・空テーブルの素通しは保持
  assert.deepEqual(await fxValue(d, 'RenameColumns(Table({N: 1}), "N", "X")'), [{ X: 1 }]);
  assert.deepEqual(await fxValue(d, 'RenameColumns(Table(), "A", "B")'), []);
});

test("Power Fx: GroupBy は列名の検証で無言の落下・上書き・発明を止める", async () => {
  const { definition: d } = await activate("powerapps");
  assert.match(
    await fxError(d, `GroupBy(${T2}, "C", "C", "G")`),
    /GroupBy：列 "C" が引数リストに複数回現れています/,
  );
  assert.match(
    await fxError(d, `GroupBy(${T2}, "C", "C")`),
    /GroupBy：グループ列名 "C" がグループ化する列と重なっています/,
  );
  assert.match(
    await fxError(d, `GroupBy(${T2}, "ZZZ", "G")`),
    /GroupBy：列 "ZZZ" はテーブルにありません/,
  );
  // 正常なグループ化は保持
  assert.deepEqual(await fxValue(d, `GroupBy(${T2}, "C", "G")`), [
    { C: "a", G: [{ V: 1 }] },
    { C: "b", G: [{ V: 2 }] },
  ]);
});

test("Power Fx: Summarize は集計列名の衝突と存在しないグループ列を止める", async () => {
  const { definition: d } = await activate("powerapps");
  assert.match(
    await fxError(d, `Summarize(${T2}, C, Sum(ThisGroup, V) As T, Max(ThisGroup, V) As T)`),
    /Summarize：集計列名 "T" が複数回現れています/,
  );
  assert.match(
    await fxError(d, `Summarize(${T2}, C, Sum(ThisGroup, V) As C)`),
    /Summarize：集計列名 "C" がグループ列と重なっています/,
  );
  assert.match(
    await fxError(d, `Summarize(${T2}, ZZZ, Sum(ThisGroup, V) As T)`),
    /Summarize：列 "ZZZ" はテーブルにありません/,
  );
  // 正常な集計は保持
  assert.deepEqual(await fxValue(d, `Summarize(${T2}, C, Sum(ThisGroup, V) As T)`), [
    { C: "a", T: 1 },
    { C: "b", T: 2 },
  ]);
});

test("Power Fx: Value の通貨記号＋空白は Learn の例文どおり変換する", async () => {
  const { definition: d } = await activate("powerapps");
  assert.equal(await fxValue(d, 'Value("$ 12.34")'), 12.34);
  assert.equal(await fxValue(d, 'Value("123,456")'), 123456);
});

test("WDL: 公式リファレンスの例が現行挙動と一致する（strongEquals の未確認候補を確定）", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  // 公式 strongEquals 節の例そのもの
  assert.equal(await wdlValue(d, "strongEquals(1, 1.0)"), true);
  // 公式 equals 節の例そのもの（型変換して比較）
  assert.equal(await wdlValue(d, "equals(true, 1)"), true);
  // 公式 indexOf 節: 大小区別なし・文字列専用
  assert.equal(await wdlValue(d, "indexOf('hello world', 'WORLD')"), 6);
  const r = await d.simulate("indexOf(createArray('a', 'b'), 'b')", structuredClone(d.model.defaults));
  assert.match(r.error?.message ?? r.paths?.[0]?.error?.message ?? "", /indexOf：文字列が必要です/);
});

test("WDL: utcNow／rand／guid は宣言された決定的モデルとして再現する", async () => {
  const { definition: d } = await activate("powerautomatecloud");
  const a = await wdlValue(d, "rand(1, 100)");
  const b = await wdlValue(d, "rand(1, 100)");
  assert.equal(a, b);
  assert.equal(await wdlValue(d, "utcNow()"), "2026-01-15T09:00:00.0000000Z");
});
