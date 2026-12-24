// CONV-R6-STORAGE: 収束判定ラウンド第5試行（土台 65f4ec1＝修正バッチ47）の
// STORAGE レーン回帰テスト。第4試行で直した "__proto__" キー対策の保持を
// 再実測し、同根の兄弟キー攻撃を全チョークポイントで洗った結果を固定する。
// あわせて本ラウンドで発見・是正した欠陥の回帰を含む:
//  - 欠陥: templateId／draftOrigin の「値」が "__proto__" の場合、復元時に
//    draftKey へ採用され、アプリ自身が byTemplate["__proto__"] を書き込み、
//    次回起動時に自ら書いたデータを破損扱いして通知＋退避が誤発火していた。
//    sanitizeDraftSnapshotFields で値としても破損として取り除き、
//    fileDraft でも多層防御として経路を断った。
// 角度: S-01（保存データ保全）／E-01（破損・移行）／E-10（複数タブ競合）／
// D-12（セッション状態分離）／E-03（ファイル取込境界）を新規シード・
// 新規形状で実施。実 save() の合成（sanitize→merge→adopt→detect）を
// そのまま使う。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { definitions, advancedOnlyDefinitions, getDefinition } from "../js/types/registry.js";
import { parseJsonLocated } from "../js/core/data.js";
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

// 起動ブロックの実実行ハーネス（第4試行と同型）。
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

const HOSTILE = ["__proto__", "constructor", "prototype", "toString", "hasOwnProperty",
  "valueOf", "isPrototypeOf", "propertyIsEnumerable", "__defineGetter__", "__defineSetter__",
  "__lookupGetter__", "__lookupSetter__"];
const PAYLOAD = { polluted: "yes", code: "INJECTED" };
const goodSlot = { code: "ok", templateId: "", auto: false, sort: "original", pathId: null, model: { A1: "m" }, modelText: null, draftOrigin: "" };
function assertClean(tag) {
  assert.equal({}.polluted, undefined, tag + ": ({}).polluted");
  assert.equal(Object.prototype.polluted, undefined, tag + ": Object.prototype.polluted");
  assert.equal({}.injected, undefined, tag + ": ({}).injected");
  assert.equal({}.code, undefined, tag + ": ({}).code");
}
// 自有キー（"__proto__" を含む）を安全に扱う正規化文字列化（キーソート済み）。
function canon(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v) ?? "undefined";
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
}

// ---------- S-01: 兄弟キーの全表（種類ID／テンプレートID／項目名／モデル内キー） ----------

test("conv-r6 S-01: 兄弟キー全表 — 種類IDとして（__proto__ のみ破損として落ち、他は自有キーで逐語保持）", () => {
  for (const K of HOSTILE) {
    const raw = '{"drafts":{' + JSON.stringify(K) + ":" + JSON.stringify({ ...goodSlot, byTemplate: {}, freeDraft: { code: "f" } }) +
      ',"vba":' + JSON.stringify({ ...goodSlot, byTemplate: {}, freeDraft: { code: "f" } }) + '},"active":"vba"}';
    const { drafts, invalid } = sanitizeDrafts(JSON.parse(raw).drafts);
    assertClean("type-id " + K);
    assert.equal(Object.getPrototypeOf(drafts), Object.prototype, K);
    if (K === "__proto__") {
      assert.equal(invalid, true, K);
      assert.equal(Object.hasOwn(drafts, K), false, K);
      assert.equal(drafts.vba.code, "ok", K);
    } else {
      assert.equal(invalid, false, K);
      assert.equal(drafts[K].code, "ok", K);
      const rt = JSON.parse(JSON.stringify({ drafts })).drafts;
      assert.equal(rt[K].code, "ok", K + " round-trip");
      assertClean("type-id rt " + K);
    }
  }
});

test("conv-r6 S-01: 兄弟キー全表 — テンプレートIDとして（同上）", () => {
  for (const K of HOSTILE) {
    const bt = JSON.parse("{" + JSON.stringify(K) + ":" + JSON.stringify({ code: "SLOT" }) + ',"real":' + JSON.stringify({ code: "REAL" }) + "}");
    const { drafts, invalid } = sanitizeDrafts({ vba: { ...goodSlot, byTemplate: bt, freeDraft: { code: "f" } } });
    assertClean("template-id " + K);
    const out = drafts.vba.byTemplate;
    assert.equal(Object.getPrototypeOf(out), Object.prototype, K);
    if (K === "__proto__") {
      assert.equal(invalid, true, K);
      assert.equal(Object.hasOwn(out, K), false, K);
      assert.equal(out.real.code, "REAL", K);
      assert.equal(pickTemplateDraft(drafts.vba, K), null, K);
    } else {
      assert.equal(out[K].code, "SLOT", K);
      assert.equal(pickTemplateDraft(drafts.vba, K)?.code, "SLOT", K);
    }
  }
});

test("conv-r6 S-01: 兄弟キー全表 — エントリ／スロットの追加項目名として（__proto__ のみ除去、他は前方互換で保持）", () => {
  for (const K of HOSTILE) {
    const entryObj = JSON.parse('{"code":"top","templateId":"","byTemplate":{},"freeDraft":{"code":"f"},' + JSON.stringify(K) + ":" + JSON.stringify(PAYLOAD) + "}");
    const { drafts, invalid } = sanitizeDrafts({ vba: entryObj });
    assertClean("field " + K);
    assert.equal(Object.getPrototypeOf(drafts.vba), Object.prototype, K);
    if (K === "__proto__") {
      assert.equal(invalid, true, K);
      assert.equal(Object.hasOwn(drafts.vba, K), false, K);
    } else {
      assert.deepEqual(drafts.vba[K], PAYLOAD, K);
    }
    const slotObj = JSON.parse('{"code":"s",' + JSON.stringify(K) + ":" + JSON.stringify(PAYLOAD) + "}");
    const r2 = sanitizeDrafts({ vba: { code: "t", byTemplate: { t1: slotObj }, freeDraft: { code: "f" } } });
    assertClean("slot field " + K);
    if (K === "__proto__") assert.equal(Object.hasOwn(r2.drafts.vba.byTemplate.t1, K), false, K);
    else assert.deepEqual(r2.drafts.vba.byTemplate.t1[K], PAYLOAD, K);
  }
});

test("conv-r6 S-01: 兄弟キー全表 — モデル内キー（最上位・入れ子とも逐語保持され、汚染しない）", () => {
  for (const K of HOSTILE) {
    const model = JSON.parse('{"A1":"m",' + JSON.stringify(K) + ":" + JSON.stringify(PAYLOAD) + ',"nested":{"deep":' + JSON.stringify({ [K]: PAYLOAD }) + "}}");
    const { drafts, invalid } = sanitizeDrafts({ vba: { ...goodSlot, model, byTemplate: {}, freeDraft: { code: "f" } } });
    assertClean("model " + K);
    assert.equal(invalid, false, K);
    const rt = JSON.parse(JSON.stringify(drafts));
    assert.deepEqual(rt.vba.model[K], PAYLOAD, K);
    assert.equal(Object.getPrototypeOf(rt.vba.model), Object.prototype, K);
    assertClean("model rt " + K);
  }
});

// ---------- 本ラウンドの欠陥: templateId／draftOrigin の値としての "__proto__" ----------

test("conv-r6 欠陥回帰: draftOrigin の値 \"__proto__\" は破損として取り除かれ、アプリ自身の保存が次回起動で破損扱いされない", () => {
  const planted = { code: "Sub A()\nEnd Sub", templateId: "", draftOrigin: "__proto__", byTemplate: {}, freeDraft: { code: "free" }, model: null, modelText: null, auto: false, sort: "original", pathId: null };
  const raw = JSON.stringify({ drafts: { vba: planted }, active: "vba" });
  const st = makeStorage({ "programming-practice-v3": raw });
  const b1 = boot(st);
  // 植え付けられた値は破損として通知＋原文退避され、フィールドは落ちる。
  assert.equal(b1.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), raw);
  assert.equal(b1.drafts.vba.draftOrigin, undefined);
  assert.equal(b1.drafts.vba.code, planted.code);
  // 復元時の draftKey は ""（自由編集）になる。
  const draftKey = b1.drafts.vba?.draftOrigin ?? b1.drafts.vba?.templateId ?? "";
  assert.equal(draftKey, "");
  // 編集して保存しても byTemplate["__proto__"] は書かれない。
  const snapshot = { code: "Sub A()\n' edited\nEnd Sub", templateId: "", auto: false, sort: "original", pathId: null, model: null, modelText: null, draftOrigin: draftKey };
  const mergedBase = mergeActivePrevious(b1.baseDrafts.vba, b1.drafts.vba, b1.drafts.vba);
  let next = { vba: fileDraft(mergedBase, snapshot, draftKey) };
  let final = mergeDraftsForSave(b1.baseDrafts, next, b1.drafts, "vba");
  final = adoptStoredCurrentSlot(b1.baseDrafts, final, b1.drafts, "vba", draftKey);
  const savedRaw = JSON.stringify({ active: "vba", drafts: final });
  assert.equal(Object.hasOwn(final.vba.byTemplate || {}, "__proto__"), false);
  assert.equal(final.vba.freeDraft.code, snapshot.code);
  // 次回起動: アプリ自身が書いたデータで通知は立たない。
  const b2 = boot(makeStorage({ "programming-practice-v3": savedRaw }));
  assert.equal(b2.recoveredDraftNotice, false);
  assert.equal(b2.drafts.vba.freeDraft.code, snapshot.code);
  assertClean("draftOrigin regression");
});

test("conv-r6 欠陥回帰: templateId の値 \"__proto__\" も同様に取り除かれる（エントリ／スロット／freeDraft）", () => {
  const r = sanitizeDrafts({
    vba: {
      code: "t", templateId: "__proto__", draftOrigin: "t1",
      byTemplate: { t1: { code: "s", templateId: "__proto__", draftOrigin: "__proto__" } },
      freeDraft: { code: "f", templateId: "__proto__" },
    },
  });
  assert.equal(r.invalid, true);
  assert.equal(r.drafts.vba.templateId, undefined);
  assert.equal(r.drafts.vba.draftOrigin, "t1");
  assert.equal(r.drafts.vba.byTemplate.t1.templateId, undefined);
  assert.equal(r.drafts.vba.byTemplate.t1.draftOrigin, undefined);
  assert.equal(r.drafts.vba.byTemplate.t1.code, "s");
  assert.equal(r.drafts.vba.freeDraft.templateId, undefined);
  // 対照: "constructor" 等の値はテンプレートIDとして無害なため保持される。
  const ok = sanitizeDrafts({ vba: { code: "t", templateId: "constructor", draftOrigin: "toString", byTemplate: {}, freeDraft: { code: "f" } } });
  assert.equal(ok.invalid, false);
  assert.equal(ok.drafts.vba.templateId, "constructor");
  assert.equal(ok.drafts.vba.draftOrigin, "toString");
});

test("conv-r6 欠陥回帰: fileDraft の多層防御 — draftKey \"__proto__\" は freeDraft へ格納され、スナップショットの値も残らない", () => {
  const snapshot = { code: "new", templateId: "__proto__", auto: false, sort: "original", pathId: null, model: null, modelText: null, draftOrigin: "__proto__" };
  const e = fileDraft({ byTemplate: {}, freeDraft: { code: "old" } }, snapshot, "__proto__");
  assertClean("fileDraft guard");
  assert.equal(Object.hasOwn(e.byTemplate || {}, "__proto__"), false);
  assert.equal(e.freeDraft.code, "new");
  assert.equal(e.freeDraft.draftOrigin, "");
  assert.equal(e.freeDraft.templateId, "");
  assert.equal(e.draftOrigin, "");
  // 通常の draftKey は従来どおり byTemplate へ。
  const e2 = fileDraft({ byTemplate: {} }, { ...snapshot, templateId: "t1", draftOrigin: "t1" }, "t1");
  assert.equal(e2.byTemplate.t1.code, "new");
});

// ---------- E-10/D-12: マージパイプラインに敵対的IDを混ぜた合成 ----------

function composeSave(base, mine, stored, activeId, snapshot, draftKey) {
  const previous = mine[activeId] || {};
  const mergedBase = mergeActivePrevious(base[activeId], previous, stored?.[activeId]);
  const next = structuredClone(mine);
  next[activeId] = fileDraft(mergedBase, snapshot, draftKey);
  let final = mergeDraftsForSave(base, next, stored, activeId);
  final = adoptStoredCurrentSlot(base, final, stored, activeId, draftKey);
  const conflicts = detectDraftConflicts(base, final, stored, activeId);
  return { final, conflicts };
}
const slotX = (code, over = {}) => ({ code, templateId: "", auto: false, sort: "original", pathId: null, model: { A1: "m" }, modelText: null, draftOrigin: "", ...over });
const entryX = (topCode, over = {}) => ({ ...slotX(topCode), byTemplate: {}, freeDraft: slotX("free0"), ...over });

test("conv-r6 E-10: 敵対的ID（constructor／toString）を含む保存合成でも採用・競合検出が通常どおり働く", () => {
  const base = sanitizeDrafts({ vba: entryX("top", { byTemplate: { t1: slotX("s0") } }), constructor: entryX("ctor-old") }).drafts;
  const storedRaw = { vba: entryX("top", { byTemplate: { t1: slotX("s1") } }), constructor: entryX("ctor-top") };
  storedRaw.vba.byTemplate["toString"] = slotX("ts-slot");
  const stored = sanitizeDrafts(storedRaw).drafts;
  const mine = structuredClone(base);
  const snapshot = { ...slotX("top"), templateId: "", draftOrigin: "" };
  const { final, conflicts } = composeSave(base, mine, stored, "vba", snapshot, "");
  assertClean("merge hostile");
  assert.equal(final.vba.byTemplate.t1.code, "s1");
  assert.equal(final.vba.byTemplate["toString"].code, "ts-slot");
  assert.equal(final["constructor"].code, "ctor-top");
  assert.deepEqual(conflicts, []);
});

test("conv-r6 E-10: 未整復の stored に __proto__ スロットがあってもマージは飛ばし、検出は発火する（多層防御の確認）", () => {
  const storedEntry = JSON.parse('{"code":"t","byTemplate":{"__proto__":' + JSON.stringify(slotX("ghost")) + '},"freeDraft":{"code":"f"}}');
  const merged = mergeActivePrevious(null, { code: "t", byTemplate: {}, freeDraft: { code: "f" } }, storedEntry);
  assertClean("merge skip");
  assert.equal(Object.hasOwn(merged.byTemplate, "__proto__"), false);
  const conflicts = detectDraftConflicts({}, { vba: merged }, { vba: storedEntry }, "vba");
  assert.ok(conflicts.includes("vba:__proto__"), JSON.stringify(conflicts));
});

// ---------- プロパティテスト（新規シード） ----------

test("conv-r6 property: sanitize は冪等で、invalid は内容変化と一致し、汚染しない（2000反復・敵対的キー混入）", () => {
  let seed = 20261122;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const TYPE_POOL = ["vba", "python", "r", "unknown-x", ...HOSTILE];
  const FIELD_POOL = ["constructor", "__proto__", "toString", "extra1"];
  const randValue = (depth) => {
    const r = rnd();
    if (depth > 2 || r < 0.35) return pick(["text", "", "0", "🙂"]);
    if (r < 0.5) return Math.floor(rnd() * 100);
    if (r < 0.6) return rnd() < 0.5;
    if (r < 0.7) return null;
    if (r < 0.85) return [randValue(depth + 1), randValue(depth + 1)];
    const o = {};
    for (let i = 0, n = Math.floor(rnd() * 3); i < n; i++) o[pick(FIELD_POOL)] = randValue(depth + 1);
    return o;
  };
  const randSlot = () => {
    const s = { code: pick(["c1", "c2", ""]), templateId: pick(["", "t1", "__proto__", "constructor"]), draftOrigin: pick(["", "t1", "__proto__"]), auto: rnd() < 0.5, sort: "original", pathId: null, model: { A1: "m" }, modelText: null };
    if (rnd() < 0.25) Object.defineProperty(s, pick(FIELD_POOL), { value: structuredClone(PAYLOAD), enumerable: true, writable: true, configurable: true });
    if (rnd() < 0.15) s.code = 42; // 型破損
    if (rnd() < 0.15) s.model = JSON.parse('{"__proto__":' + JSON.stringify(PAYLOAD) + "}");
    return s;
  };
  const randEntry = () => {
    const e = { ...randSlot(), byTemplate: {}, freeDraft: randSlot() };
    for (let i = 0, n = Math.floor(rnd() * 3); i < n; i++) Object.defineProperty(e.byTemplate, pick(["t1", "t2", ...HOSTILE]), { value: randSlot(), enumerable: true, writable: true, configurable: true });
    if (rnd() < 0.1) e.byTemplate = [1, 2]; // 型破損
    if (rnd() < 0.1) e.freeDraft = "broken"; // 型破損
    return e;
  };
  for (let iter = 0; iter < 2000; iter++) {
    const input = {};
    for (let i = 0, n = Math.floor(rnd() * 4); i < n; i++) {
      const id = pick(TYPE_POOL);
      // JSON 由来の自有キー意味論を再現するため、代入でなく定義する。
      Object.defineProperty(input, id, { value: rnd() < 0.08 ? "not-a-record" : randEntry(), enumerable: true, writable: true, configurable: true });
    }
    const before = canon(input);
    const out1 = sanitizeDrafts(input);
    assertClean("sanitize property iter " + iter);
    assert.equal(canon(input), before, "input mutated at iter " + iter);
    const out2 = sanitizeDrafts(out1.drafts);
    assert.equal(out2.invalid, false, "not idempotent (invalid) at iter " + iter);
    assert.equal(canon(out2.drafts), canon(out1.drafts), "not idempotent at iter " + iter);
    assert.equal(out1.invalid, canon(input) !== canon(out1.drafts), "invalid flag mismatch at iter " + iter);
    // 往復: JSON 化して戻しても内容は変わらない。
    const rt = sanitizeDrafts(JSON.parse(JSON.stringify(out1.drafts)));
    assert.equal(rt.invalid, false, "round-trip invalid at iter " + iter);
    assert.equal(canon(rt.drafts), canon(out1.drafts), "round-trip mismatch at iter " + iter);
  }
});

test("conv-r6 property: 敵対的ID混入の保存合成で保護単位の無言消失ゼロ（1500反復・新規シード）", () => {
  let seed = 135792468;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const TYPES = ["vba", "python", "constructor"];
  const SLOTS = ["t1", "toString", "hasOwnProperty"];
  const CODES = ["", "A", "B", "C"];
  const randEntry = () => {
    const e = entryX(pick(CODES), { model: { A1: pick(["m1", "m2"]) }, freeDraft: slotX(pick(CODES)) });
    for (const s of SLOTS) if (rnd() < 0.5) e.byTemplate[s] = slotX(pick(CODES), { templateId: s, draftOrigin: s });
    return e;
  };
  const unitsOf = (drafts, activeId) => {
    const list = [];
    for (const id of Object.keys(drafts || {})) {
      if (id !== activeId) { list.push([id, drafts?.[id]]); continue; }
      list.push([id + ":top", { model: drafts?.[id]?.model ?? null, modelText: drafts?.[id]?.modelText ?? null }]);
      list.push([id + ":freeDraft", drafts?.[id]?.freeDraft]);
      for (const s of Object.keys(drafts?.[id]?.byTemplate || {})) list.push([id + ":" + s, drafts?.[id]?.byTemplate?.[s]]);
    }
    return list;
  };
  for (let iter = 0; iter < 1500; iter++) {
    const activeId = pick(TYPES);
    const mk = () => { const o = {}; for (const t of TYPES) if (rnd() < 0.8) o[t] = randEntry(); return o; };
    const base = sanitizeDrafts(mk()).drafts;
    const stored = sanitizeDrafts(mk()).drafts;
    const mine = structuredClone(base);
    // このタブはアクティブ種類の現在スロットだけ編集する（他単位は未編集）。
    const draftKey = pick(["", ...SLOTS]);
    const snapshot = { ...slotX(pick(CODES)), templateId: draftKey, draftOrigin: draftKey };
    const { final, conflicts } = composeSave(base, mine, stored, activeId, snapshot, draftKey);
    assertClean("merge property iter " + iter);
    const baseU = new Map(unitsOf(base, activeId));
    const finalU = new Map(unitsOf(final, activeId));
    for (const [label, sVal] of unitsOf(stored, activeId)) {
      if (label === activeId + ":top" || label === activeId + ":freeDraft" && draftKey === "" || label === activeId + ":" + draftKey) continue; // 自分が編集中の単位は対象外
      const bVal = baseU.get(label);
      if (canon(sVal) === canon(bVal)) continue; // 他タブも変更していない
      const fVal = finalU.get(label);
      assert.ok(canon(fVal) === canon(sVal) || conflicts.includes(label),
        "silent loss of " + label + " at iter " + iter + " conflicts=" + JSON.stringify(conflicts));
    }
  }
});

// ---------- E-01: 起動の新規形状 ----------

const goodEntry = { code: "Sub A()\nEnd Sub", templateId: "", byTemplate: {}, freeDraft: { code: "free" } };

test("conv-r6 E-01: byTemplate が配列／エントリが配列・null の部分破損は項目だけ落ちて通知される", () => {
  const raw = JSON.stringify({
    drafts: {
      vba: { ...goodEntry, byTemplate: [1, 2, 3] },
      python: [1, 2],
      r: null,
      c: { ...goodEntry, code: "int main(){}" },
    },
    active: "c",
  });
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), raw);
  assert.equal(r.drafts.vba.byTemplate, undefined);
  assert.equal(r.drafts.vba.code, goodEntry.code);
  assert.equal(r.drafts.python, undefined);
  assert.equal(r.drafts.r, undefined);
  assert.equal(r.drafts.c.code, "int main(){}");
});

test("conv-r6 E-01: v2 の種類キー \"__proto__\" も移行時に落ちて recovery-v2 へ退避される", () => {
  const raw = '{"drafts":{"__proto__":' + JSON.stringify(goodEntry) + ',"python":' + JSON.stringify({ ...goodEntry, code: "py" }) + '},"active":"python"}';
  const st = makeStorage({ "macro-practice-v2": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v2"), raw);
  assert.deepEqual(Object.keys(r.drafts), ["python"]);
  assertClean("v2 proto");
});

test("conv-r6 E-01: 深い入れ子のモデルと孤立サロゲートのコードが逐語で往復する", () => {
  let deep = { leaf: 1 };
  for (let i = 0; i < 200; i++) deep = { n: deep };
  const entryObj = { ...goodEntry, code: "a\uD800b\uDFFFc", model: deep };
  const raw = JSON.stringify({ drafts: { vba: entryObj }, active: "vba" });
  const r = boot(makeStorage({ "programming-practice-v3": raw }));
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(r.drafts.vba.code, entryObj.code);
  assert.equal(canon(r.drafts.vba.model), canon(deep));
});

test("conv-r6 E-01: 大量の種類エントリ（10000件）でも起動が完了し内容が保たれる", () => {
  const drafts = {};
  for (let i = 0; i < 10000; i++) drafts["lang" + i] = { ...goodEntry, code: "code" + i };
  const raw = JSON.stringify({ drafts, active: "vba" });
  const r = boot(makeStorage({ "programming-practice-v3": raw }));
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(Object.keys(r.drafts).length, 10000);
  assert.equal(r.drafts.lang9999.code, "code9999");
});

test("conv-r6 E-01: 保存された active が敵対的文字列でも先頭の種類へ安全に落ちる", () => {
  for (const K of HOSTILE) assert.equal(getDefinition(K), definitions[0], K);
  assert.equal(getDefinition("python").id, "python");
  assert.equal(getDefinition(undefined), definitions[0]);
});

// ---------- S-01: 実 save() の容量（サイズ依存）・一過性失敗 ----------

const saveFnSource = extractFunctions(appSource, ["save"]);
function makeSession(storage, initialEditor) {
  const els = {
    editor: { value: initialEditor },
    modelJson: { value: "" },
    auto: { checked: false },
    sort: { value: "original" },
    sheet: { querySelectorAll: () => [] },
    storageNotice: { hidden: true },
    conflictNotice: { hidden: true },
  };
  const $ = (id) => els[id];
  const fn = new Function(
    "localStorage", "$", "els",
    `
    const getDefinition = (id) => ({ id: id || "vba", model: { kind: "text", defaults: {} } });
    let active = getDefinition("vba");
    let templateId = "", draftKey = "", paths = [], current = 0;
    ${bootPureFns}
    ${extractFunctions(appSource, ["fileDraft", "mergeActivePrevious", "mergeDraftsForSave", "adoptStoredCurrentSlot", "detectDraftConflicts", "retryPendingRecoveries"])}
    ${bootBlock}
    active = getDefinition("vba");
    ${saveFnSource}
    return { save, els, get drafts() { return drafts; }, get baseDrafts() { return baseDrafts; }, get storageBlocked() { return storageBlocked; } };
    `,
  );
  return fn(storage, $, els);
}
const seedEntry = { code: "ORIGINAL", templateId: "", byTemplate: {}, freeDraft: { code: "ORIGINAL" }, model: { A1: "m" }, modelText: null, auto: false, sort: "original", pathId: null, draftOrigin: "" };

test("conv-r6 S-01 save: 容量がサイズ依存でも、超過時は通知＋メモリ保持、縮小後は保存できる", () => {
  const seedRaw = JSON.stringify({ drafts: { vba: seedEntry }, active: "vba" });
  const st = makeStorage({ "programming-practice-v3": seedRaw }, { byteBudget: seedRaw.length + 500 });
  const s = makeSession(st, "x".repeat(5000));
  s.save();
  assert.equal(s.els.storageNotice.hidden, false);
  assert.equal(s.drafts.vba.code.length, 5000);
  assert.equal(JSON.parse(st.map.get("programming-practice-v3")).drafts.vba.code, "ORIGINAL");
  s.els.editor.value = "small";
  s.save();
  assert.equal(s.els.storageNotice.hidden, true);
  assert.equal(JSON.parse(st.map.get("programming-practice-v3")).drafts.vba.code, "small");
});

test("conv-r6 S-01 save: 一過性の書き込み失敗は次の保存で回復し、データは失われない", () => {
  const seedRaw = JSON.stringify({ drafts: { vba: seedEntry }, active: "vba" });
  const st = makeStorage({ "programming-practice-v3": seedRaw }, { failFirstSet: true });
  const s = makeSession(st, "EDITED");
  s.save();
  assert.equal(s.els.storageNotice.hidden, false);
  assert.equal(JSON.parse(st.map.get("programming-practice-v3")).drafts.vba.code, "ORIGINAL");
  s.save();
  assert.equal(s.els.storageNotice.hidden, true);
  assert.equal(JSON.parse(st.map.get("programming-practice-v3")).drafts.vba.code, "EDITED");
});

test("conv-r6 S-01 save: 保存直前の読み直しで stored に __proto__ 種類があっても、保存結果へ混入しない", () => {
  const seedRaw = JSON.stringify({ drafts: { vba: seedEntry }, active: "vba" });
  const st = makeStorage({ "programming-practice-v3": seedRaw });
  const s = makeSession(st, "EDITED");
  // 他タブが（壊れた経路で）__proto__ 種類を含む保存を書いた状況を再現する。
  st.map.set("programming-practice-v3", '{"drafts":{"__proto__":' + JSON.stringify({ ...seedEntry, code: "GHOST" }) + ',"vba":' + JSON.stringify(seedEntry) + '},"active":"vba"}');
  s.save();
  const saved = JSON.parse(st.map.get("programming-practice-v3"));
  assert.equal(Object.hasOwn(saved.drafts, "__proto__"), false);
  assert.equal(saved.drafts.vba.code, "EDITED");
  assertClean("save stored proto");
});

// ---------- 学習用JSONパーサ（保存モデルと同根のキー対策） ----------

test("conv-r6 S-01: parseJsonLocated は兄弟キーを受け入れ、危険キーは深さによらず拒否する", () => {
  for (const K of ["__defineGetter__", "__lookupSetter__", "toString", "hasOwnProperty", "__proto__ ", " constructor"]) {
    const { data } = parseJsonLocated("{" + JSON.stringify(K) + ': 1, "a": {' + JSON.stringify(K) + ": 2}}");
    assert.equal(data[K], 1, K);
    assert.equal(data.a[K], 2, K);
    assert.equal(Object.getPrototypeOf(data), Object.prototype, K);
  }
  assertClean("parseJsonLocated");
  for (const src of ['{"__proto__":1}', '{"a":{"constructor":1}}', '{"a":[{"prototype":1}]}', '{"\\u005f\\u005fproto\\u005f\\u005f":1}'])
    assert.throws(() => parseJsonLocated(src), /使用できません/, src);
  assert.throws(() => parseJsonLocated('{"a":1,"\\u0061":2}'), /重複/);
  let src = '{"v":1}';
  for (let i = 0; i < 60; i++) src = '{"n":' + src + "}";
  assert.ok(parseJsonLocated(src).data);
  assert.throws(() => parseJsonLocated('{"n":'.repeat(70) + "1" + "}".repeat(70)), /深すぎます/);
});

// ---------- 設定（レイアウト）の敵対的入力 ----------

function memStorage(map) {
  return { getItem: (k) => (k in map ? map[k] : null), setItem: (k, v) => { map[k] = String(v); } };
}

// バッチ52: モード保存値の敵対的形状テスト（getMode）は、簡易／高度モードの
// 廃止と js/core/mode.js の削除に伴い除去した。旧モード保存キーは
// アプリから読まれないため、敵対的形状の値が残っていても影響しない。
test("conv-r6 settings: レイアウト保存値の敵対的形状は項目ごとに標準へ落ち、パネルは重複しない", () => {
  const K = layoutMod.LAYOUT_STORAGE_KEY;
  const raw = '{"slots":{"side":["__proto__","constructor","used"],"bottom":["trace"]},"sideWidthPct":"30","bottomHeightPx":1e9}';
  const s = layoutMod.getLayoutSettings(memStorage({ [K]: raw }));
  assert.deepEqual(s.slots.side, ["used"]);
  assert.deepEqual(s.slots.bottom, ["trace", "final"]);
  assert.equal(s.sideWidthPct, null);
  // bottomHeightPx は移行読取り専用で出力に残らず、範囲外なら移行もされない。
  assert.ok(!("bottomHeightPx" in s));
  assert.deepEqual(s.panelHeightsPx, { editor: null, trace: null, final: null, chart: null, image: null });
  const n = layoutMod.normalizeLayoutSettings(JSON.parse('{"__proto__":{"polluted":1},"slots":{"side":["final"],"bottom":[]},"sideWidthPct":30,"bottomHeightPx":300}'));
  assertClean("layout");
  assert.equal(n.sideWidthPct, 30);
  assert.deepEqual(n.slots.side, ["final", "used"]);
  assert.deepEqual(n.slots.bottom, ["trace"]);
  const d = layoutMod.normalizeLayoutSettings({ slots: { side: ["trace", "trace"], bottom: ["trace"] } });
  assert.deepEqual([...d.slots.side, ...d.slots.bottom].sort(), ["final", "trace", "used"]);
  // 範囲境界: 端は通り、範囲外は null。
  assert.equal(layoutMod.normalizeLayoutSettings({ sideWidthPct: 15 }).sideWidthPct, 15);
  assert.equal(layoutMod.normalizeLayoutSettings({ sideWidthPct: 50 }).sideWidthPct, 50);
  assert.equal(layoutMod.normalizeLayoutSettings({ sideWidthPct: 14 }).sideWidthPct, null);
  // 旧 bottomHeightPx は移行元として読め、出力は按分値になる（900→538/350）。
  assert.deepEqual(layoutMod.normalizeLayoutSettings({ bottomHeightPx: 900 }).panelHeightsPx, { editor: null, trace: 538, final: 350, chart: null, image: null });
  assert.deepEqual(layoutMod.normalizeLayoutSettings({ bottomHeightPx: 901 }).panelHeightsPx, { editor: null, trace: null, final: null, chart: null, image: null });
  assert.equal(layoutMod.normalizeLayoutSettings({ sideWidthPct: NaN }).sideWidthPct, null);
});

// ---------- E-03: ファイル取込の新規形状 ----------

test("conv-r6 E-03: UTF-16 の切断・孤立サロゲート・NUL文字は拒否される", () => {
  assert.throws(() => decodeFile(new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0x42]).buffer, "a.bas"), /文字コードを判定できないか/);
  assert.throws(() => decodeFile(new Uint8Array([0xff, 0xfe, 0x00, 0xd8]).buffer, "a.bas"), /文字コードを判定できないか/);
  // UTF-16LE で "A\0B": バイト列の NUL 検査は UTF-16 経路では効かないが、復号後の制御文字検査で拒否される。
  assert.throws(() => decodeFile(new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0x00, 0x00, 0x42, 0x00]).buffer, "a.bas"), /バイナリファイルの可能性があるため/);
});

test("conv-r6 E-03: CP932 の未完リードバイトは拒否され、種類別拡張子はその種類の集合で判定される", () => {
  assert.throws(() => decodeFile(new Uint8Array([0x82]).buffer, "a.bas"), /文字コードを判定できないか/);
  const enc = new TextEncoder().encode("print(1)");
  assert.equal(decodeFile(enc.buffer, "a.py", [".py"]).text, "print(1)");
  assert.throws(() => decodeFile(enc.buffer, "a.bas", [".py"]), /ファイルを選んでください/);
});

test("conv-r6 E-03: ファイル名の形状（末尾空白・改行・空・拡張子のみ）と長さ境界（アストラル文字）", () => {
  const enc = new TextEncoder().encode("x");
  assert.equal(decodeFile(enc.buffer, ".bas").text, "x");
  assert.throws(() => decodeFile(enc.buffer, "a.bas "), /ファイルを選んでください/);
  assert.throws(() => decodeFile(enc.buffer, "a.bas\n"), /ファイルを選んでください/);
  assert.throws(() => decodeFile(enc.buffer, ""), /ファイルを選んでください/);
  // 長さ上限は UTF-16 単位で数える（編集欄の length と同じ定義）。
  const ok = new TextEncoder().encode("𐮷".repeat(50000));
  assert.equal(decodeFile(ok.buffer, "a.txt").text.length, 100000);
  const ng = new TextEncoder().encode("𐮷".repeat(50001));
  assert.throws(() => decodeFile(ng.buffer, "a.txt"), /100000文字以内/);
});
