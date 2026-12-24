// バッチ52（簡易モード廃止・単一モード化＋リファレンス3レベル化）の回帰テスト。
//
// 固定する内容:
//  1. 単一モード化: app.js／worker.js／index.html からモード機構
//     （mode.js の import、モード切替 UI、Worker の advanced フィールド）が
//     消えていること。js/core/mode.js 自体が存在しないこと。
//  2. レベル表（ref-levels-data.js）の整合性: 全17種を覆い、L1 合計が
//     基礎カタログの実数 1,407 件に一致し、L1∩L2 が空で、L1／L2 の名前が
//     合成カタログに実在すること（代表3種で実カタログと突き合わせ）。
//  3. referenceLevel／countByLevel の導出が合成カタログ全体で
//     L1 1,407／L2 2,495／L3 26,276／全 30,178 になること（代表3種＋
//     データ表の算術で全種を担保）。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { REF_LEVELS } from "../js/core/ref-levels-data.js";
import { referenceLevel, countByLevel } from "../js/core/ref-levels.js";
import {
  definitions,
  advancedOnlyDefinitions,
  getDefinition,
} from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog, countByStatus } from "../js/core/catalog.js";

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");

// ---- 1. 単一モード化の構造 ----

test("batch52: app.js はモード機構を持たず、常に高度カタログを構築する", () => {
  const src = read("../js/app.js");
  assert.ok(!src.includes("core/mode.js"), "mode.js を import しない");
  assert.ok(!/\bgetMode\b/.test(src), "getMode を使わない");
  assert.ok(!/\bsetMode\b/.test(src), "setMode を使わない");
  assert.ok(!src.includes("changeMode"), "モード切替ハンドラが無い");
  assert.ok(!src.includes("modeSimple"), "簡易ボタンへの参照が無い");
  assert.ok(!src.includes("modeAdvanced"), "高度ボタンへの参照が無い");
  assert.ok(!src.includes("MODE_NOTES"), "モード別開示文が無い");
  assert.ok(src.includes("COVERAGE_NOTE"), "単一の収録範囲開示文がある");
  assert.ok(src.includes("applyCatalog()"), "カタログ再構築が常時呼ばれる");
  assert.ok(!/if \(mode === "advanced"\)/.test(src), "モード条件分岐が無い");
});

test("batch52: worker.js は advanced フィールドなしで常に有効化する", () => {
  const src = read("../js/worker.js");
  assert.ok(!src.includes("data.advanced"), "data.advanced を読まない");
  assert.ok(src.includes("activateAdvanced(definition)"), "有効化は常時試行");
});

test("batch52: index.html にモード切替 UI が無く、レベルフィルタと開示文がある", () => {
  const html = read("../index.html");
  assert.ok(!html.includes("modeSimple"), "簡易ボタンが無い");
  assert.ok(!html.includes("modeAdvanced"), "高度ボタンが無い");
  assert.ok(!html.includes("mode-toggle"), "モードトグルが無い");
  assert.ok(!html.includes("簡易"), "「簡易」の文言が無い");
  assert.ok(html.includes('id="coverageNote"'), "収録範囲の開示文の置き場がある");
  assert.ok(html.includes('id="refLevelFilter"'), "レベルフィルタがある");
  const select = html.slice(html.indexOf('id="refLevelFilter"'));
  assert.ok(
    select.indexOf('<option value="1">') >= 0 &&
      select.indexOf('<option value="1">') < select.indexOf('<option value="all">'),
    "レベルフィルタの既定（先頭）はレベル1",
  );
});

test("batch52: js/core/mode.js は削除されている", () => {
  assert.ok(
    !fs.existsSync(new URL("../js/core/mode.js", import.meta.url)),
    "mode.js が存在しない",
  );
});

// ---- 2. レベル表の整合性 ----

test("batch52: レベル表は全17種を覆い、L1 合計が基礎カタログ実数 1,410 に一致する", () => {
  const ids = [...definitions, ...advancedOnlyDefinitions].map((d) => d.id);
  assert.deepEqual(Object.keys(REF_LEVELS).sort(), [...ids].sort());
  let l1 = 0,
    l2 = 0;
  for (const id of ids) {
    const entry = REF_LEVELS[id];
    assert.ok(Array.isArray(entry.l1) && Array.isArray(entry.l2), id);
    const set1 = new Set(entry.l1);
    assert.equal(set1.size, entry.l1.length, `${id}: L1 に重複が無い`);
    for (const name of entry.l2)
      assert.ok(!set1.has(name), `${id}: L1∩L2 が空（${name}）`);
    l1 += entry.l1.length;
    l2 += entry.l2.length;
  }
  assert.equal(l1, 1410, "L1 合計＝基礎カタログ（基礎16種の base 合計）");
  /* バッチ53統合再生成の最終実測 2,498（CAT-R10-01 の scan 是正 +560、
     IJ-12 の imagej −1、SR-15 の autohotkey +1、XDATA・PYREF の python +3）
     修正バッチ59前提更新：バッチ58でレベル表の再生成が漏れていた分を
     正規生成経路で再生成し、python の L2 が 614→623（+9）となり合計 2,507。
     修正バッチ60前提更新：inspect 3型14件の新設で python の L2 が
     623→626（+3）となり合計 2,510。
     修正バッチ95 A2F 前提更新：R33-15 是正＋Date.prototype.* 41件の
     unsupported 化に伴う正規再生成で javascript の L2 が 91→87（−4）と
     なり合計 2,506。
     修正バッチ100前提更新：prose 群(b) の std:: 接頭辞剥離で基礎カタログ
     同名項目の影に隠れていた errno／EDOM／EINVAL／LC_ALL が解決可能に
     なり、cpp の L2 が 575→579（+4）となり合計 2,510。
     修正バッチ101前提更新：A2b 是正（#define 項目93件の std:: 接頭辞除去）
     で cpp の6項目（ATOMIC_FLAG_INIT／L_tmpnam／MB_LEN_MAX／SIGINT／
     TIME_UTC／math_errhandling）が解決可能になり、cpp の L2 が
     579→585（+6）となり合計 2,516。 */
  assert.equal(l2, 2516, "L2 合計＝機械抽出の実数");
});

test("batch52: L1 は基礎カタログそのもの（代表3種で実データと一致）", async () => {
  for (const id of ["python", "vba", "powerautomatecloud"]) {
    const def = getDefinition(id);
    const baseNames = (def.reference || []).map((r) => r.name).sort();
    if (id === "powerautomatecloud") {
      // 旧・高度専用種別は全項目が高度側のため L1 は空（台帳の集計定義どおり）。
      assert.deepEqual(REF_LEVELS[id].l1, []);
    } else {
      assert.deepEqual(REF_LEVELS[id].l1, baseNames, id);
    }
  }
});

test("batch52: L1／L2 の名前は合成カタログに実在し、レベル別件数が合う（代表3種）", async () => {
  for (const id of ["python", "vba", "powerautomatecloud"]) {
    const def = getDefinition(id);
    const merged = mergeCatalog(def, await loadAdvanced(def));
    const names = new Set(merged.reference.map((r) => r.name));
    for (const name of [...REF_LEVELS[id].l1, ...REF_LEVELS[id].l2])
      assert.ok(names.has(name), `${id}: ${name} が合成カタログに実在する`);
    const counts = countByLevel(id, merged.reference);
    assert.equal(counts.total, merged.reference.length, id);
    assert.equal(counts[1], REF_LEVELS[id].l1.length, id);
    assert.equal(counts[2], REF_LEVELS[id].l2.length, id);
    assert.equal(
      counts[3],
      merged.reference.length - counts[1] - counts[2],
      id,
    );
  }
});

// ---- 3. referenceLevel の導出 ----

test("batch52: referenceLevel は L1／L2／L3 を正しく返し、未知の名前は L3", () => {
  assert.equal(referenceLevel("python", { name: "print" }), 1);
  assert.equal(referenceLevel("python", "print"), 1);
  assert.equal(referenceLevel("python", REF_LEVELS.python.l2[0]), 2);
  assert.equal(referenceLevel("powerautomatecloud", "add"), 2);
  assert.equal(
    referenceLevel("python", "存在しない名前.batch52"),
    3,
  );
  assert.equal(referenceLevel("python", {}), 3);
  assert.equal(referenceLevel("python", null), 3);
});

test("batch52: 全種のレベル別件数の算術（F-02 総数 30,227 と一致）", async () => {
  // データ表＋合成カタログ総数から全種のレベル分布を再構成し、
  // F-02 の総数・内訳がレベル導入で変わらないことを担保する。
  let total = { total: 0, supported: 0, unsupported: 0, unverified: 0 };
  let levels = { 1: 0, 2: 0, 3: 0 };
  for (const stub of [...definitions, ...advancedOnlyDefinitions]) {
    const def = getDefinition(stub.id);
    const merged = mergeCatalog(def, await loadAdvanced(def));
    const c = countByStatus(merged.reference);
    total.total += c.total;
    total.supported += c.supported;
    total.unsupported += c.unsupported;
    total.unverified += c.unverified;
    const lc = countByLevel(def.id, merged.reference);
    levels[1] += lc[1];
    levels[2] += lc[2];
    levels[3] += lc[3];
    assert.equal(lc.total, c.total, def.id);
  }
  // バッチ53前提更新：CAT-R10-01 の scan 是正でレベル表を正規生成経路で
  // 再生成し L2 が 560件増（cpp +520／c +27／powerapps +10／autohotkey +3）。
  // あわせて CAT-R10-06 で AHK に Error 束ね項目（supported）を追加したため
  // 総数 +1／対応 +1。実測根拠は修正報告 CATALOG-FIX.md。
  // バッチ53統合再生成（全レーン統合後の最終実測）：L2 は CATALOG 単独時の
  // 2,495 から imagej −1（IJ-12 の lineTo 除去）／autohotkey +1（SR-15 の
  // scan 解決）／python +3（XDATA・PYREF の例文是正）で 2,498、L3 は 26,273。
  assert.deepEqual(total, {
    total: 30227,
    /* バッチ53統合実測（全レーン統合後の再集計）：総数 +1 は CATALOG
       CAT-R10-06 の AHK Error 束ね項目追加。対応 11,884 の内訳は
       バッチ52時点 11,880 から C++ +4（CFAM-CC-14）／ImageJ +1
       （IJ-11(d) Plot.enableLive 対応化）／Python −2（XDATA XD9-01）／
       AHK +1（CAT-R10-06）。未対応 18,062／未検証 232。
       修正バッチ58前提更新：Python リファレンス新規29件（全て supported、
       実 CPython 3.12.3 検証済み）の追加で総数 +29／対応 +29。
       修正バッチ60前提更新：第16試行 CATALOG 裁定による inspect 3型14件
       （全て supported）の追加で総数 +14／対応 +14。
       修正バッチ61前提更新：inspect 関数2件（classify_class_attrs／getargs、
       いずれも unsupported）の追加で総数 +2／未対応 +2。 */
    /* 修正バッチ95 A2 項目2前提更新：Date.prototype.* 41件の
       supported→unsupported 是正で対応 −41／未対応 +41（総数不変）。 */
    /* 修正バッチ185前提更新：JavaScript 基礎カタログにグラフ描画関数
       3件（lineChart／scatterChart／barChart、全て supported）を追加し
       総数 +3／対応 +3。レベルは L1 のみ +3（build-ref-levels --measure
       実測：L1 1,410／L2 2,516／L3 26,301）。 */
    supported: 11890,
    unsupported: 18105,
    unverified: 232,
  });
  /* バッチ53統合実測：レベル表は全レーン統合後に正規生成経路で再生成した
     最終値（L1 1,407／L2 2,498／L3 26,273）。内訳は上記の F-02 コメントと
     CATALOG-FIX.md／IJ-FIX.md を参照。
     修正バッチ58：新規29件はいずれも L3 のため L3 のみ +29。
     修正バッチ59：バッチ58で再生成が漏れていたレベル表を正規生成経路
     （scripts/build-ref-levels.mjs）で再生成し、L2 +9／L3 −9（総数不変）。
     再生成漏れ自体は tests/fix59-py-reflevels.test.js のピンで検出する。
     修正バッチ60：inspect 3型14件の新設に伴い同経路で再生成し、
     L2 +3（本体3件）／L3 +11（フィールド11件）。
     修正バッチ61：inspect 関数2件の新設に伴い同経路で再生成し、L3 +2
     （L1／L2 の格納リスト自体はバイト不変）。 */
  /* 修正バッチ95 A2F：javascript の4項目が L2→L3 へ移動し L2 −4／L3 +4。 */
  /* 修正バッチ100：cpp の4項目（errno／EDOM／EINVAL／LC_ALL）が L3→L2 へ
     移動し L2 +4／L3 −4（総数不変）。 */
  /* 修正バッチ101：A2b 是正で cpp の6項目（ATOMIC_FLAG_INIT／L_tmpnam／
     MB_LEN_MAX／SIGINT／TIME_UTC／math_errhandling）が L3→L2 へ移動し
     L2 +6／L3 −6（総数不変）。 */
  assert.deepEqual(levels, { 1: 1410, 2: 2516, 3: 26301 });
});
