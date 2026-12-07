// バッチ53（UI修正レーン）の回帰テスト。
// 対象: BROWSER#1（練習ビューの検索へのレベル／状態フィルタ漏れと
// レベル0件種別の無言空表示）、BROWSER#2（VBA シートの非有限数値）、
// BROWSER#3（遅延ファイルを持たない種別の虚偽の読込失敗注記）、
// STORAGE ST-01〜ST-09（複数タブ巻き戻し、モデル自己破損、v2退避、
// 高度テンプレート復元、モデル漏洩、未反映エラー残留、pathId漏洩、
// 未知 sort、設定ラベル）。
//
// js/app.js は Node で直接 import できない（モジュールレベルで DOM を
// 駆動する）ため、muse-fix-ui.test.js と同じ作法で対象関数をソースから
// 抽出して評価する。DOM が要る関数には最小のフェイクを渡す。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced, clearAdvancedCache } from "../js/core/advanced-loader.js";
import { mergeCatalog, itemStatus, statusInfo } from "../js/core/catalog.js";
import { referenceLevel, countByLevel } from "../js/core/ref-levels.js";

const appSource = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");

function extractFunctions(source, names) {
  const chunks = [];
  for (const name of names) {
    const start = source.indexOf("function " + name + "(");
    assert.ok(start >= 0, name + " not found in js/app.js");
    let depth = 0,
      state = "code";
    let j = source.indexOf("{", start);
    for (; j < source.length; j++) {
      const c = source[j],
        next = source[j + 1];
      if (state === "code") {
        if (c === "'") state = "single";
        else if (c === '"') state = "double";
        else if (c === "`") state = "template";
        else if (c === "/" && next === "/") {
          state = "line";
          j++;
        } else if (c === "/" && next === "*") {
          state = "block";
          j++;
        } else if (c === "{") depth++;
        else if (c === "}") {
          depth--;
          if (depth === 0) {
            j++;
            break;
          }
        }
      } else if (state === "single") {
        if (c === "\\") j++;
        else if (c === "'") state = "code";
      } else if (state === "double") {
        if (c === "\\") j++;
        else if (c === '"') state = "code";
      } else if (state === "template") {
        if (c === "\\") j++;
        else if (c === "`") state = "code";
      } else if (state === "line") {
        if (c === "\n") state = "code";
      } else if (state === "block") {
        if (c === "*" && next === "/") {
          state = "code";
          j++;
        }
      }
    }
    chunks.push(source.slice(start, j));
  }
  return chunks.join("\n");
}

// ---- 最小フェイク DOM（renderRefs／fullRefs／getModel 用） ----
class FakeEl {
  constructor(tag, text) {
    this.tagName = String(tag || "div").toUpperCase();
    this.textContent = text ?? "";
    this.childNodes = [];
    this.value = "";
    this.classList = { add() {} };
  }
  append(...nodes) {
    for (const n of nodes) if (n) this.childNodes.push(n);
  }
  replaceChildren(...nodes) {
    this.childNodes = [];
    this.append(...nodes);
  }
  get childElementCount() {
    return this.childNodes.length;
  }
  setAttribute() {}
}

// renderRefs／fullRefs を、フェイク $ と実物の基盤 API で評価する。
function buildRefRenderers({ activeDef, reference }) {
  const els = {
    referenceSearch: new FakeEl("input"),
    fullSearch: new FakeEl("input"),
    refStatusFilter: new FakeEl("select"),
    refLevelFilter: new FakeEl("select"),
    refList: new FakeEl("div"),
    fullReferences: new FakeEl("div"),
  };
  els.refStatusFilter.value = "all";
  els.refLevelFilter.value = "1";
  const $ = (id) => els[id];
  const el = (tag, text, cls) => new FakeEl(tag, text);
  const factory = new Function(
    "$",
    "el",
    "reference",
    "active",
    "itemStatus",
    "statusInfo",
    "referenceLevel",
    "countByLevel",
    extractFunctions(appSource, [
      "statusWithFallback",
      "referenceOnlyMark",
      "applyReferenceOnlyMark",
      "refSearchText",
      "refLevelMatches",
      "renderRefs",
      "fullRefs",
    ]) +
      "\nreturn { renderRefs, fullRefs };",
  );
  const fns = factory(
    $,
    el,
    reference,
    activeDef,
    itemStatus,
    statusInfo,
    referenceLevel,
    countByLevel,
  );
  return { els, ...fns };
}

// ---- BROWSER#1: 練習ビュー検索へのフィルタ漏れ ----

test("batch53 BROWSER#1: 練習ビューの一覧はレベル／状態フィルタの影響を受けない", async () => {
  const def = getDefinition("powerautomatecloud");
  const merged = mergeCatalog(def, await loadAdvanced(def));
  assert.equal(merged.reference.length, 137, "前提: PAクラウドは全137件・L1は0件");
  const { els, renderRefs } = buildRefRenderers({
    activeDef: def,
    reference: merged.reference,
  });
  // リファレンスビューのフィルタが既定（レベル1）＋状態絞り込みでも、
  // 練習ビューでは全件が見えること。
  els.refLevelFilter.value = "1";
  els.refStatusFilter.value = "supported";
  els.referenceSearch.value = "";
  renderRefs();
  assert.equal(els.refList.childElementCount, 137);
  els.referenceSearch.value = "add";
  renderRefs();
  assert.ok(
    els.refList.childElementCount >= 1,
    "add がヒットする（フィルタ漏れ時は 0 件だった）",
  );
  const names = els.refList.childNodes.map((n) => n.textContent);
  assert.ok(names.some((n) => n.includes("add")), "add を含む項目が返る");
});

test("batch53 BROWSER#1: Python の L2／L3 項目も練習ビューで検索できる", async () => {
  const def = getDefinition("python");
  const merged = mergeCatalog(def, await loadAdvanced(def));
  const { els, renderRefs } = buildRefRenderers({
    activeDef: def,
    reference: merged.reference,
  });
  els.refLevelFilter.value = "1"; // リファレンスビューの既定が残っていても
  els.referenceSearch.value = "json.loads"; // L2 項目が練習ビューで見つかる
  renderRefs();
  assert.deepEqual(
    els.refList.childNodes.map((n) => n.textContent),
    ["json.loads"],
  );
});

test("batch53 BROWSER#1: リファレンスビューで選択レベルが0件なら理由と対処が表示される", async () => {
  const def = getDefinition("powerautomatecloud");
  const merged = mergeCatalog(def, await loadAdvanced(def));
  const { els, fullRefs } = buildRefRenderers({
    activeDef: def,
    reference: merged.reference,
  });
  // refArticle のフェイク: カード1件を表す要素を返すよう差し替える代わりに、
  // fullRefs が append する要素数を数える。refArticle は抽出範囲外のため
  // グローバル解決になるので、ここでは件数表示メッセージだけを検証する。
  els.refLevelFilter.value = "1";
  els.fullSearch.value = "";
  fullRefs();
  assert.equal(els.fullReferences.childElementCount, 1, "空ではなく通知要素が1件出る");
  const msg = els.fullReferences.childNodes[0].textContent;
  assert.match(msg, /選択中のレベルには該当する項目がありません/);
  assert.match(msg, /全レベル.*137 件/);
});

// ---- BROWSER#2: VBA シートの非有限数値 ----

test("batch53 BROWSER#2: シート入力 1e309 は Infinity にならず文字列として保持される", () => {
  const inputs = [
    { dataset: { cell: "A1" }, value: "1e309" },
    { dataset: { cell: "A2" }, value: "-1e309" },
    { dataset: { cell: "A3" }, value: "1.5e3" },
    { dataset: { cell: "B1" }, value: "123" },
    { dataset: { cell: "B2" }, value: "'123" },
    { dataset: { cell: "B3" }, value: "abc" },
  ];
  const $ = (id) =>
    id === "sheet" ? { querySelectorAll: () => inputs } : { value: "" };
  const active = { model: { kind: "sheet", defaults: {} } };
  const factory = new Function(
    "$",
    "active",
    extractFunctions(appSource, ["getModel"]) + "\nreturn getModel;",
  );
  const getModel = factory($, active);
  const model = getModel();
  assert.equal(model.A1, "1e309");
  assert.equal(typeof model.A1, "string");
  assert.equal(model.A2, "-1e309");
  assert.equal(model.A3, 1500);
  assert.equal(model.B1, 123);
  assert.equal(model.B2, "123");
  assert.equal(model.B3, "abc");
  // エンジン側の帰結: 文字列として渡れば TypeName は String になり、
  // "Infinity" が Double として表示されることはない。
  const vba = getDefinition("vba");
  const r = vba.simulate(
    'Sub Main()\nDebug.Print TypeName(Range("A1").Value)\nDebug.Print Range("A1").Value\nEnd Sub',
    { A1: model.A1 },
  );
  const out = (r.paths?.[0]?.outputs || []).map((o) => o.text).join(" ");
  assert.ok(!out.includes("Infinity"), "出力に Infinity が現れない");
});

// ---- BROWSER#3: 遅延ファイルを持たない種別は探査しない ----

test("batch53 BROWSER#3: 遅延ファイルを持たない3種は loaded/missing/failed すべて空で返る", async () => {
  for (const id of ["powerautomate", "pseudo", "powerautomatecloud"]) {
    clearAdvancedCache();
    const r = await loadAdvanced(getDefinition(id), { refresh: true });
    assert.deepEqual(r.loaded, [], id);
    assert.deepEqual(r.missing, [], id);
    assert.deepEqual(r.failed, [], id);
    assert.deepEqual(r.referenceAdvanced, [], id);
  }
  // 対照: 遅延ファイルを持つ種別は従来どおり読み込まれる。
  clearAdvancedCache();
  const py = await loadAdvanced(getDefinition("python"), { refresh: true });
  assert.ok(py.referenceAdvanced.length > 0, "python の高度項目は読める");
});

// ---- ST-02: #modelJson の非オブジェクト JSON をモデルとして保存しない ----

test("batch53 ST-02: save() のモデル取り込みはプレーンオブジェクト（と null）だけを採用する", () => {
  assert.match(
    appSource,
    /const parsed = JSON\.parse\(modelText\);\s*\n\s*\/\/ バッチ53（ST-02）/,
    "save() に ST-02 のガードがある",
  );
  assert.match(
    appSource,
    /if \(isPlainRecord\(parsed\) \|\| parsed === null\) model = parsed;/,
    "非レコードの JSON 値は model に代入されない",
  );
});

// ---- ST-03: v2 部分破損の退避再試行で原文が使われる ----

test("batch53 ST-03: v2 退避の pendingRecoveries には migrated.raw ではなく原文 raw が積まれる", () => {
  assert.ok(
    !appSource.includes(
      '{ key: "programming-practice-recovery-v2", raw: migrated.raw }',
    ),
    "存在しない migrated.raw を積む旧コードが無い",
  );
  assert.ok(
    appSource.includes('{ key: "programming-practice-recovery-v2", raw }'),
    "原文 raw が積まれる",
  );
  // parseLegacyV2 の kind:"drafts" 戻り値に raw が無いことの確認（前提の固定）。
  const factory = new Function(
    extractFunctions(appSource, ["parseLegacyV2"]) + "\nreturn parseLegacyV2;",
  );
  const parseLegacyV2 = factory();
  const m = parseLegacyV2('{"active":"python","drafts":{"python":{"code":"x"}}}');
  assert.equal(m.kind, "drafts");
  assert.ok(!("raw" in m), "drafts 戻り値に raw は含まれない（だから raw を使う）");
});

// ---- ST-08: 未知の sort は original へ整復される（破損扱いしない） ----

test("batch53 ST-08: sanitizeDrafts は未知の sort を original に寄せ、invalid にしない", () => {
  const factory = new Function(
    extractFunctions(appSource, [
      "isPlainRecord",
      "sanitizeDraftSnapshotFields",
      "sanitizeDrafts",
    ]) + "\nreturn sanitizeDrafts;",
  );
  const sanitizeDrafts = factory();
  const { drafts, invalid } = sanitizeDrafts({
    python: { code: "print(1)", sort: "unknown-sort-mode" },
    vba: { code: "x", sort: "long" },
  });
  assert.equal(drafts.python.sort, "original");
  assert.equal(drafts.vba.sort, "long", "正当な sort はそのまま");
  assert.equal(invalid, false, "表示だけの項目は破損扱いにしない");
});

// ---- ST-01／ST-04／ST-05／ST-06／ST-09: 配線の固定（実挙動は監査プローブで検証） ----

test("batch53 ST-01: save() は採用した単位を baseDrafts へ反映しない作りになっている", () => {
  assert.match(appSource, /const slotAdopted =/, "採用判定がある");
  assert.match(appSource, /if \(\(slotAdopted \|\| topAdopted\) && baseDrafts\[active\.id\]\)/, "base の据え置き処理がある");
});

test("batch53 ST-04: 高度テンプレート選択の復元待ちが配線されている", () => {
  assert.match(appSource, /pendingTemplateId/, "復元待ちの状態がある");
  assert.match(
    appSource,
    /templateId:\s*\n?\s*templateId \|\|\s*\n?\s*\(typeof pendingTemplateId !== "undefined" \? pendingTemplateId : ""\)/,
    "save() が復元待ちの選択を消さずに記録する",
  );
  assert.match(
    appSource,
    /templates\.some\(\(t\) => t\.id === pendingTemplateId\)/,
    "applyCatalog が合成済み一覧で照合して復元する",
  );
});

test("batch53 ST-05: 未訪問テンプレートでもモデルは既定へ初期化される", () => {
  assert.match(
    appSource,
    /fillSheet\(t\.model \|\| active\.model\.defaults\);/,
    "loadTemplate が t.model の有無にかかわらず fillSheet する",
  );
  assert.ok(
    !appSource.includes("if (t.model) fillSheet(t.model);"),
    "旧い条件付き初期化が残っていない",
  );
});

test("batch53 ST-06: アクションエディタの未反映エラーをコード置換時に破棄する窓口がある", () => {
  const ae = read("../js/core/action-editor.js");
  assert.match(ae, /clearPendingErrors: \(\) => pendingEdits\.clear\(\)/);
  const calls = appSource.match(/editorPlugin\?\.clearPendingErrors\?\.\(\)/g) || [];
  assert.ok(calls.length >= 3, "loadTemplate／importFile／editor.oninput の3経路で呼ばれる");
});

test("batch53 ST-07: loadTemplate が切り替え先スロットの pathId を save へ渡す", () => {
  assert.match(appSource, /pathIdOverrideArmed = true;/);
  assert.match(
    appSource,
    /pathIdOverrideArmed\s*\n?\s*\? pathIdOverride\s*\n?\s*: previous\.pathId\)/,
    "save() が受け渡しを優先し、前スロットの pathId を引き継がない",
  );
});

test("batch53 ST-09: 設定ビューの used パネル名は練習ビューの見出しと一致する", () => {
  assert.ok(appSource.includes('used: "使用中の項目"'));
  assert.ok(!appSource.includes('used: "使用した関数"'));
  assert.ok(read("../index.html").includes("<h2>使用中の項目</h2>"));
});
