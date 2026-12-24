// CONV-R7-STORAGE: 収束判定ラウンド第6試行（土台 584332a＝修正バッチ48）の
// STORAGE レーン回帰テスト。
// 本ラウンドで発見・是正した欠陥:
//  - mergeActivePrevious のスロット読みがプロトタイプ連鎖を辿り、
//    byTemplate に自有キーが無い Object.prototype メンバ名
//    （"toString"・"constructor" 等10名）について、継承された関数が
//    スロット値として混入していた。混入した関数は JSON.stringify で
//    黙って落ちて stored のスロットが失われ、structuredClone が例外を
//    投げるため save() の基底スナップショット更新まで失敗し、保存失敗の
//    通知が立ったままになっていた（S-01／E-10）。読みを自有キー意味論へ
//    統一して是正（キーとしての "__proto__" 対策＝第4試行、値としての
//    "__proto__" 対策＝第5試行と同根の、読み側の兄弟表面）。
// あわせて本ラウンドで新規形状として実施した角度の固定を含む:
//  危険キー全表×値位置の往復（第5試行の値側是正の保持）、CP932 取込→
//  保存→復元の逐語往復、空ファイル取込の「1行」表示観察の現物確認、
//  設定（モード／レイアウト）の容量超過時非永続（開示済み設計）の現物。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as layoutMod from "../js/core/layout.js";
import { decodeFile } from "../js/import.js";

const appSource = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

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
        else if (c === "/" && next === "/") { state = "line"; j++; }
        else if (c === "/" && next === "*") { state = "block"; j++; }
        else if (c === "{") depth++;
        else if (c === "}") { depth--; if (depth === 0) { j++; break; } }
      } else if (state === "single") { if (c === "\\") j++; else if (c === "'") state = "code"; }
      else if (state === "double") { if (c === "\\") j++; else if (c === '"') state = "code"; }
      else if (state === "template") { if (c === "\\") j++; else if (c === "`") state = "code"; }
      else if (state === "line") { if (c === "\n") state = "code"; }
      else if (state === "block") { if (c === "*" && next === "/") { state = "code"; j++; } }
    }
    chunks.push(source.slice(start, j));
  }
  return chunks.join("\n");
}

const F = new Function(
  extractFunctions(appSource, [
    "isPlainRecord", "sanitizeDraftSnapshotFields", "sanitizeDrafts",
    "parseLegacyV2", "parseLegacyV1", "fileDraft", "mergeActivePrevious",
    "mergeDraftsForSave", "adoptStoredCurrentSlot", "detectDraftConflicts",
    "pickTemplateDraft", "retryPendingRecoveries",
  ]) +
    "\nreturn { isPlainRecord, sanitizeDraftSnapshotFields, sanitizeDrafts, parseLegacyV2, parseLegacyV1, fileDraft, mergeActivePrevious, mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts, pickTemplateDraft, retryPendingRecoveries };",
)();
const { sanitizeDrafts, fileDraft, mergeActivePrevious, mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts, pickTemplateDraft } = F;

// 起動ブロックの実実行ハーネス（第4・第5試行と同型）。
const bootPureFns = extractFunctions(appSource, [
  "isPlainRecord", "sanitizeDraftSnapshotFields", "sanitizeDrafts", "parseLegacyV2", "parseLegacyV1",
]);
const bootStart = appSource.indexOf("let drafts = {},");
const bootEndMarker = "let baseDrafts = structuredClone(drafts);";
const bootBlock = appSource.slice(bootStart, appSource.indexOf(bootEndMarker) + bootEndMarker.length);
function makeStorage(initial = {}, opts = {}) {
  const map = new Map(Object.entries(initial));
  const state = { throwOnGet: !!opts.throwOnGet, throwAllSet: !!opts.throwAllSet, throwKeys: opts.throwKeys || null, byteBudget: opts.byteBudget ?? null, failFirstSet: !!opts.failFirstSet, setCalls: 0 };
  return {
    map, state,
    getItem(k) { if (state.throwOnGet) throw Error("unavailable"); return map.has(k) ? map.get(k) : null; },
    setItem(k, v) {
      state.setCalls++;
      if (state.failFirstSet && state.setCalls === 1) throw Error("transient");
      if (state.throwAllSet || state.throwKeys?.has(k)) throw Error("QuotaExceededError");
      if (state.byteBudget != null && String(v).length > state.byteBudget) throw Error("QuotaExceededError");
      map.set(k, String(v));
    },
    removeItem(k) { map.delete(k); },
  };
}
function boot(storage) {
  const fn = new Function(
    "localStorage",
    `
    const getDefinition = (id) => ({ id: id || "vba", model: { kind: "text", defaults: {} } });
    let active = null;
    ${bootPureFns}
    ${bootBlock}
    return { drafts, active, storageBlocked, recoveredDraftNotice, pendingRecoveries, baseDrafts };
    `,
  );
  return fn(storage);
}

// Object.prototype のメンバ名（"__proto__" は代入・キー側で別途対策済み、
// "prototype" は通常オブジェクトからは継承されない対照群）。
const PROTO_MEMBERS = ["constructor", "toString", "hasOwnProperty",
  "valueOf", "isPrototypeOf", "propertyIsEnumerable", "__defineGetter__",
  "__defineSetter__", "__lookupGetter__", "__lookupSetter__"];
const slot = (code) => ({ code, templateId: "", auto: false, sort: "original", pathId: null, model: { A1: "m" }, modelText: null, draftOrigin: "" });
const topEntry = (code, extra = {}) => ({ code, templateId: "", auto: false, sort: "original", pathId: null, model: {}, modelText: null, draftOrigin: "", ...extra });

// ---- 本ラウンドの欠陥の回帰 ----

test("R7欠陥: mergeActivePrevious は stored の危険名スロットを関数でなく実物として採用する", () => {
  for (const name of [...PROTO_MEMBERS, "prototype"]) {
    const base = topEntry("b");
    const mine = topEntry("m", { byTemplate: { t1: slot("mine-t1") } });
    const storedRaw = topEntry("s", { byTemplate: { [name]: slot("evil-" + name) } });
    const stored = sanitizeDrafts({ vba: storedRaw }).drafts.vba;
    const merged = mergeActivePrevious(base, mine, stored);
    const v = merged.byTemplate?.[name];
    assert.equal(typeof v, "object", name + ": スロットがオブジェクトでない");
    assert.equal(v.code, "evil-" + name, name + ": stored のスロットが採用されていない");
    assert.doesNotThrow(() => structuredClone(merged), name + ": structuredClone が投げた");
    const round = JSON.parse(JSON.stringify(merged));
    assert.equal(round.byTemplate[name].code, "evil-" + name, name + ": JSON 往復で落ちた");
    assert.equal(merged.byTemplate.t1.code, "mine-t1", name + ": 既存スロットが壊れた");
  }
});

test("R7欠陥: base／mine に自有の危険名スロットがあり stored に無い場合も関数が混入しない", () => {
  for (const name of PROTO_MEMBERS) {
    const base = topEntry("b", { byTemplate: { [name]: slot("base-" + name) } });
    const mine = topEntry("m", { byTemplate: { [name]: slot("base-" + name) } });
    const stored = topEntry("s", { byTemplate: { t1: slot("stored-t1") } });
    const merged = mergeActivePrevious(base, mine, stored);
    assert.equal(typeof merged.byTemplate[name], "object", name);
    assert.equal(merged.byTemplate[name].code, "base-" + name, name + ": 自分の版が保持されていない");
    assert.equal(merged.byTemplate.t1.code, "stored-t1", name);
    assert.doesNotThrow(() => structuredClone(merged), name);
  }
});

test("R7欠陥: 自分が変更した危険名スロットは stored より優先される（従来の意味論の保持）", () => {
  for (const name of PROTO_MEMBERS) {
    const base = topEntry("b", { byTemplate: { [name]: slot("base") } });
    const mine = topEntry("m", { byTemplate: { [name]: slot("mine-changed") } });
    const stored = topEntry("s", { byTemplate: { [name]: slot("stored-other") } });
    const merged = mergeActivePrevious(base, mine, stored);
    assert.equal(merged.byTemplate[name].code, "mine-changed", name);
  }
});

test("R7欠陥: save() 合成全体で危険名スロットが落ちず、基底複製も成功する", () => {
  const name = "toString";
  const base = { vba: topEntry("b") };
  const minePrev = topEntry("m", { byTemplate: { t1: slot("mine-t1") } });
  const stored = { vba: topEntry("s", { byTemplate: { [name]: slot("evil") } }) };
  const mergedPrev = mergeActivePrevious(base.vba, minePrev, stored.vba);
  let drafts = { vba: fileDraft(mergedPrev, topEntry("edited"), "") };
  drafts = mergeDraftsForSave(base, drafts, stored, "vba");
  drafts = adoptStoredCurrentSlot(base, drafts, stored, "vba", "");
  assert.equal(typeof drafts.vba.byTemplate[name], "object");
  assert.equal(drafts.vba.byTemplate[name].code, "evil");
  const written = JSON.stringify({ active: "vba", drafts });
  assert.ok(written.includes("evil"), "書き込みでスロットが落ちた");
  assert.doesNotThrow(() => structuredClone(drafts), "基底スナップショット複製が投げた");
  // 採用されたので競合（喪失）としては数えない。
  assert.deepEqual(detectDraftConflicts(base, drafts, stored, "vba"), []);
});

test("R7: detectDraftConflicts は危険名スロットの実喪失を引き続き検出する（検出を弱めていない）", () => {
  const name = "toString";
  const base = { vba: topEntry("b") };
  const stored = { vba: topEntry("s", { byTemplate: { [name]: slot("other-tab") } }) };
  const fin = { vba: topEntry("s") }; // スロットを引き継がなかった最終形
  assert.deepEqual(detectDraftConflicts(base, fin, stored, "vba"), ["vba:" + name]);
});

test("R7欠陥: mergeDraftsForSave は stored に無い危険名の種類エントリで関数を選ばない", () => {
  for (const name of PROTO_MEMBERS) {
    const base = { vba: topEntry("b"), [name]: topEntry("planted") };
    const mine = { vba: topEntry("b"), [name]: topEntry("planted") };
    const stored = { vba: topEntry("b") };
    const out = mergeDraftsForSave(base, mine, stored, "vba");
    assert.equal(typeof out[name], "object", name + ": 関数が選ばれた");
    assert.equal(out[name].code, "planted", name);
    assert.doesNotThrow(() => structuredClone(out), name);
    // 逆向き: stored にだけ自有の危険名エントリがある場合は逐語採用する。
    const out2 = mergeDraftsForSave({ vba: topEntry("b") }, { vba: topEntry("b") }, stored2(name), "vba");
    assert.equal(out2[name].code, "planted2", name);
  }
  function stored2(name) {
    return { vba: topEntry("b"), [name]: topEntry("planted2") };
  }
});

test("R7: detectDraftConflicts の保守的発火は危険名でも通常名と同一（名前非依存の保持）", () => {
  // base／final が保持し stored に無いスロットは、通常名でも危険名でも
  // 同じく競合として数える（第4試行で非欠陥と再判定された保守的発火の
  // 観察家族）。自有キー読みへの統一でこの判定が変わらないことを固定する。
  for (const name of ["toString", "constructor", "t9"]) {
    const b = { vba: topEntry("b", { byTemplate: { [name]: slot("X") } }) };
    const f = { vba: topEntry("b", { byTemplate: { [name]: slot("X") } }) };
    const s = { vba: topEntry("b", { byTemplate: { t1: slot("Y") } }) };
    const conflicts = detectDraftConflicts(b, f, s, "vba");
    assert.ok(conflicts.includes("vba:" + name), name + ": " + conflicts.join(","));
    assert.ok(conflicts.includes("vba:t1"), name);
  }
});

test("R7: adoptStoredCurrentSlot は危険名 draftKey でも stored の実スロットを採用する", () => {
  const name = "toString";
  const base = { vba: topEntry("b", { byTemplate: { [name]: slot("old") } }) };
  const fin = { vba: topEntry("b", { byTemplate: { [name]: slot("old") } }) };
  const stored = { vba: topEntry("b", { byTemplate: { [name]: slot("newer") } }) };
  const out = adoptStoredCurrentSlot(base, fin, stored, "vba", name);
  assert.equal(out.vba.byTemplate[name].code, "newer");
  assert.equal(typeof out.vba.byTemplate[name], "object");
});

test("R7: 起動時に危険名スロット（整形式）は逐語保持され、通知も立たない", () => {
  for (const name of [...PROTO_MEMBERS, "prototype"]) {
    const raw = JSON.stringify({ active: "vba", drafts: { vba: topEntry("c", { byTemplate: { [name]: slot("kept-" + name) } }) } });
    const r = boot(makeStorage({ "programming-practice-v3": raw }));
    assert.equal(r.recoveredDraftNotice, false, name);
    assert.equal(r.drafts.vba.byTemplate[name].code, "kept-" + name, name);
    assert.equal(pickTemplateDraft(r.drafts.vba, name).code, "kept-" + name, name);
    assert.equal(Object.getPrototypeOf(r.drafts.vba.byTemplate), Object.prototype, name);
  }
  assert.equal({}.polluted, undefined);
});

// ---- 第4・第5試行の是正の保持（新規形状での再固定） ----

test("R7保持: キー側 __proto__（種類・スロット・フィールド）は引き続き破損として落ちる", () => {
  const raw = '{"active":"vba","drafts":{"__proto__":{"code":"x"},"vba":{"code":"ok","byTemplate":{"__proto__":{"code":"y"},"t1":{"code":"z"}},"freeDraft":{"code":"f"}}}}';
  const r = boot(makeStorage({ "programming-practice-v3": raw }));
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(r.drafts.vba.code, "ok");
  assert.equal(r.drafts.vba.byTemplate.t1.code, "z");
  assert.equal(Object.prototype.hasOwnProperty.call(r.drafts.vba.byTemplate, "__proto__"), false);
  assert.equal({}.code, undefined);
});

test("R7保持: 値側 __proto__（templateId／draftOrigin）は引き続き破損として取り除かれる", () => {
  const s = sanitizeDrafts({ vba: topEntry("c", { templateId: "__proto__", draftOrigin: "__proto__" }) });
  assert.equal(s.invalid, true);
  assert.equal(s.drafts.vba.templateId, undefined);
  assert.equal(s.drafts.vba.draftOrigin, undefined);
  const filed = fileDraft(s.drafts.vba, topEntry("c2", { templateId: "__proto__", draftOrigin: "__proto__" }), "__proto__");
  assert.equal(filed.freeDraft.templateId, "");
  assert.equal(filed.freeDraft.draftOrigin, "");
});

test("R7保持: 危険名の「値」（draftOrigin）は自有キーとして逐語往復する（過剰ブロックなし）", () => {
  for (const name of [...PROTO_MEMBERS, "prototype"]) {
    const s1 = sanitizeDrafts({ vba: topEntry("c", { draftOrigin: name }) });
    assert.equal(s1.invalid, false, name);
    assert.equal(s1.drafts.vba.draftOrigin, name, name);
    const filed = fileDraft(s1.drafts.vba, topEntry("c2", { draftOrigin: name }), name);
    const s2 = sanitizeDrafts(JSON.parse(JSON.stringify({ vba: filed })));
    assert.equal(s2.drafts.vba.byTemplate[name].code, "c2", name);
    assert.equal(pickTemplateDraft(s2.drafts.vba, name).code, "c2", name);
  }
  assert.equal({}.polluted, undefined);
});

// ---- ファイル取込と保存経路の干渉 ----

test("R7: CP932 取込テキストは保存→JSON往復→復元で逐語一致する", () => {
  // CP932: 「あ」= 0x82 0xA0、「\uF8F0」は単独バイト 0xA0 由来の私用文字。
  const bytes = new Uint8Array([0x82, 0xa0, 0x0d, 0x0a, 0x82, 0xa2, 0xa0]);
  const { text, encoding } = decodeFile(bytes.buffer, "dump.bas", [".bas", ".txt"]);
  assert.equal(encoding, "CP932（Shift_JIS）");
  assert.equal(text, "あ\nい\uf8f0");
  const s = sanitizeDrafts({ vba: topEntry(text) });
  const round = sanitizeDrafts(JSON.parse(JSON.stringify(s.drafts)));
  assert.equal(round.drafts.vba.code, text);
});

test("R7: 取込ハンドラは下書きの帰属を切り離してから編集欄へ入れる（ソース固定）", () => {
  const start = appSource.indexOf("async function importFile(file)");
  const end = appSource.indexOf('$("import").onclick');
  const body = appSource.slice(start, end);
  const resetAt = body.indexOf('draftKey = "";');
  const assignAt = body.indexOf('$("editor").value = text;');
  assert.ok(resetAt >= 0 && body.includes('templateId = "";'), "帰属リセットが無い");
  assert.ok(assignAt > resetAt, "リセットが代入より後になっている");
});

test("R7観察: 空ファイルの取込確認は「1行」と数える現行表示のまま（継続観察・実害なし）", () => {
  const { text } = decodeFile(new ArrayBuffer(0), "empty.bas", [".bas", ".txt"]);
  assert.equal(text, "");
  // importFile の確認文は text.split("\n").length を行数として出すため、
  // 空ファイルでも「1行」と表示される（第2試行からの継続観察）。
  assert.equal(text.split("\n").length, 1);
});

// ---- 設定の保存（開示済み設計の現物確認） ----

test("R7: レイアウトは保存失敗でも例外を出さずメモリで継続し、再読込では永続化されない", () => {
  // バッチ52: 本テストは元はモード（getMode/setMode）との混在だったが、
  // 簡易／高度モードの廃止と js/core/mode.js の削除に伴い、モード側の
  // 検証（保存失敗時のメモリ継続・未永続化）を除去し、レイアウト側だけを残した。
  const throwing = {
    getItem() { return null; },
    setItem() { throw Error("QuotaExceededError"); },
    removeItem() {},
  };
  const custom = { slots: { side: ["used"], bottom: ["trace", "final"] }, sideWidthPct: 30, panelHeightsPx: { editor: null, trace: 300, final: null, chart: null, image: null } };
  assert.deepEqual(layoutMod.setLayoutSettings(custom, throwing), custom);
  assert.deepEqual(layoutMod.getLayoutSettings(throwing), layoutMod.defaultLayoutSettings());
});
