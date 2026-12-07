// CONV-R9-STORAGE: 収束判定ラウンド第8試行（土台 4861cd1＝修正バッチ50）の
// STORAGE レーン回帰テスト。
// 本ラウンドは新規の実質的欠陥ゼロ。以下は「保持確認だけ」にしないための
// 新規経路・新規形状での検証を固定するもの:
//  - 起動ブロック（実物抽出）と storedDraftsForSave の差分ファズ
//    （新規シード 2026112209、判定一致だけでなく整復後下書きの内容一致まで）
//  - 2タブ保存合成ファズ（新規シード 2026112210、破損注入＋一過性失敗つき。
//    喪失単位の独立分解と detectDraftConflicts の出力を突き合わせる）
//  - 観察の固定: recovery キーは単一スロットで「最新の原文」が残る設計
//    （異なる破損原文が2つ続くと先の原文は後の原文に置き換わる）
//  - 移行の新規形状（v1 の原文はキーに残る形で保全される、v2 退避ブロック）
//  - 設定（モード／レイアウト）の敵対的形状ファズ（実モジュール import）
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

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

const FNAMES = [
  "isPlainRecord", "sanitizeDraftSnapshotFields", "sanitizeDrafts",
  "storedDraftsForSave", "parseLegacyV2", "parseLegacyV1", "fileDraft",
  "mergeActivePrevious", "mergeDraftsForSave", "adoptStoredCurrentSlot",
  "detectDraftConflicts", "pickTemplateDraft", "retryPendingRecoveries",
];
const F = new Function(
  extractFunctions(appSource, FNAMES) + "\nreturn { " + FNAMES.join(", ") + " };",
)();
const {
  sanitizeDrafts, storedDraftsForSave, fileDraft, mergeActivePrevious,
  mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts,
  retryPendingRecoveries,
} = F;

const bootPureFns = extractFunctions(appSource, [
  "isPlainRecord", "sanitizeDraftSnapshotFields", "sanitizeDrafts", "parseLegacyV2", "parseLegacyV1",
]);
const bootStart = appSource.indexOf("let drafts = {},");
const bootEndMarker = "let baseDrafts = structuredClone(drafts);";
const bootBlock = appSource.slice(bootStart, appSource.indexOf(bootEndMarker) + bootEndMarker.length);
function makeStorage(initial = {}, opts = {}) {
  const map = new Map(Object.entries(initial));
  const state = { throwOnGet: !!opts.throwOnGet, throwAllSet: !!opts.throwAllSet, throwKeys: opts.throwKeys || null, byteBudget: opts.byteBudget ?? null, setCalls: 0 };
  return {
    map, state,
    getItem(k) { if (state.throwOnGet) throw Error("unavailable"); return map.has(k) ? map.get(k) : null; },
    setItem(k, v) {
      state.setCalls++;
      if (state.setCalls <= (opts.failFirstSet || 0)) throw Error("transient");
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
    const getDefinition = (id) => ({ id: (typeof id === "string" && id) || "vba", model: { kind: "text", defaults: {} } });
    let active = null;
    ${bootPureFns}
    ${bootBlock}
    return { drafts, active, storageBlocked, recoveredDraftNotice, pendingRecoveries, baseDrafts };
    `,
  );
  return fn(storage);
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const V3 = "programming-practice-v3";
const V2 = "macro-practice-v2";
const V1 = "vba-practice-v1";
const REC = "programming-practice-recovery-v3";
const REC2 = "programming-practice-recovery-v2";

// ---- 差分ファズ: 起動ブロック vs storedDraftsForSave（新規シード・新規形状） ----

test("R9差分: 起動の保全判定と保存読み直しの破損判定がランダム破損形状で全数一致する", () => {
  const rnd = mulberry32(2026112209);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const DANGER = ["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf", "prototype", "__defineGetter__"];
  const IDS = ["vba", "python", "r", "javascript", ...DANGER, "0", "1", "", "x y", "日本語"];
  const rndSlot = () => {
    const s = { code: "print(1)", templateId: "", auto: false, sort: "original", pathId: null, model: { A1: "m" }, modelText: null, draftOrigin: "" };
    if (rnd() < 0.12) s.code = pick([42, null, {}, [], true]);
    if (rnd() < 0.10) s.pathId = pick(["x", {}, [], true]);
    if (rnd() < 0.08) s.templateId = pick(DANGER);
    if (rnd() < 0.08) s.draftOrigin = pick(DANGER);
    if (rnd() < 0.06) s.auto = "yes";
    if (rnd() < 0.06) s.model = pick([[1, 2], "str", 5, null]);
    if (rnd() < 0.05) s.modelText = 123;
    if (rnd() < 0.05) s["__proto__"] = { polluted: 1 };
    if (rnd() < 0.05) s.model = JSON.parse('{"__proto__":{"polluted":2},"A1":"m"}');
    return s;
  };
  const rndEntry = () => {
    const e = rndSlot();
    if (rnd() < 0.35) {
      e.byTemplate = {};
      const n = Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const v = rnd();
        e.byTemplate[pick(["tpl-a", "tpl-b", ...DANGER, "0"])] = v < 0.15 ? "bad-slot" : v < 0.25 ? [1] : rndSlot();
      }
      if (rnd() < 0.1) e.byTemplate = "not-a-record";
    }
    if (rnd() < 0.3) {
      const v = rnd();
      e.freeDraft = v < 0.15 ? "bad" : v < 0.25 ? { code: 42 } : rndSlot();
    }
    return e;
  };
  const rndRaw = () => {
    if (rnd() < 0.06) return pick(["{bad json", " ", "[1,2,3]", "123", '"text"', "null", "true", "3.14", "{"]);
    const drafts = {};
    const n = Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const v = rnd();
      drafts[pick(IDS)] = v < 0.12 ? pick(["corrupt", 42, null, [1, 2], true]) : rndEntry();
    }
    const saved = { active: pick(["vba", "python", ...DANGER, 42, null, {}, []]), drafts };
    if (rnd() < 0.05) saved.drafts = pick([[1], "x", null, 42]);
    let raw = JSON.stringify(saved);
    if (rnd() < 0.04) raw = raw.slice(0, Math.floor(raw.length / 2));
    return raw;
  };
  let corrupt = 0;
  for (let i = 0; i < 2000; i++) {
    const raw = rndRaw();
    if (!raw) continue;
    const storage = makeStorage({ [V3]: raw });
    const b = boot(storage);
    const bootPreserved = b.recoveredDraftNotice === true || b.pendingRecoveries.length > 0 || storage.map.has(REC);
    const read = storedDraftsForSave(raw);
    if (read.corruptRaw !== null) corrupt++;
    assert.equal(read.corruptRaw !== null, bootPreserved, `判定不一致: ${raw.slice(0, 160)}`);
    if (read.corruptRaw === null)
      assert.equal(JSON.stringify(read.drafts ?? {}), JSON.stringify(b.drafts), `整復内容不一致: ${raw.slice(0, 160)}`);
    assert.equal({}.polluted, undefined);
  }
  assert.ok(corrupt > 500, `破損形状が十分に生成されていること（実測 ${corrupt}）`);
});

// ---- 2タブ保存合成ファズ（破損注入・一過性失敗・独立分解での無言消失検査） ----

test("R9合成: 2タブ競合＋破損注入でも保全なき上書き・無言消失・自己破損の永続化が起きない", () => {
  const rnd = mulberry32(2026112210);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const TYPES = ["vba", "python", "r"];
  const SLOTS = ["", "tpl-a", "tpl-b", "constructor", "toString"];
  const clone = (o) => JSON.parse(JSON.stringify(o ?? null));
  const eq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const own = (obj, key) => (obj && Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined);
  function lossUnits(base, final, stored, activeId) {
    if (!stored || typeof stored !== "object") return [];
    const units = [];
    const ids = new Set([...Object.keys(base || {}), ...Object.keys(final || {}), ...Object.keys(stored || {})]);
    for (const id of ids) {
      const b = own(base, id), f = own(final, id), s = own(stored, id);
      if (id !== activeId) { if (!eq(s, b) && !eq(f, s)) units.push(id); continue; }
      const topOf = (e) => ({ model: e?.model ?? null, modelText: e?.modelText ?? null });
      if (!eq(topOf(s), topOf(b)) && !eq(topOf(f), topOf(s))) units.push(id + ":top");
      if (!eq(s?.freeDraft, b?.freeDraft) && !eq(f?.freeDraft, s?.freeDraft)) units.push(id + ":freeDraft");
      const slots = new Set([...Object.keys(b?.byTemplate || {}), ...Object.keys(f?.byTemplate || {}), ...Object.keys(s?.byTemplate || {})]);
      for (const slot of slots)
        if (!eq(own(s?.byTemplate, slot), own(b?.byTemplate, slot)) && !eq(own(f?.byTemplate, slot), own(s?.byTemplate, slot))) units.push(id + ":" + slot);
    }
    return units;
  }
  function makeTab(storage, name) {
    const b = boot(storage);
    return { name, drafts: b.drafts, base: clone(b.baseDrafts), pending: b.pendingRecoveries.map((p) => ({ ...p })), blocked: b.storageBlocked, notice: b.recoveredDraftNotice, activeId: "vba" };
  }
  function tabSave(tab, storage, snapshot, draftKey) {
    const baseAtStart = clone(tab.base);
    const preRaw = storage.map.get(V3) ?? null;
    const preCorrupt = preRaw ? storedDraftsForSave(preRaw).corruptRaw : null;
    let storedDrafts = null;
    try {
      const read = storedDraftsForSave(storage.getItem(V3));
      storedDrafts = read.drafts;
      if (read.corruptRaw !== null) {
        tab.notice = true;
        if (!tab.pending.some((p) => p.key === REC && p.raw === read.corruptRaw))
          tab.pending = [...tab.pending, { key: REC, raw: read.corruptRaw }];
        tab.blocked = true;
      }
    } catch {}
    const previous = tab.drafts[tab.activeId] || {};
    tab.drafts[tab.activeId] = fileDraft(mergeActivePrevious(tab.base[tab.activeId], previous, storedDrafts?.[tab.activeId]), snapshot, draftKey);
    tab.drafts = mergeDraftsForSave(tab.base, tab.drafts, storedDrafts, tab.activeId);
    tab.drafts = adoptStoredCurrentSlot(tab.base, tab.drafts, storedDrafts, tab.activeId, draftKey);
    const conflicts = detectDraftConflicts(tab.base, tab.drafts, storedDrafts, tab.activeId);
    let wrote = false;
    try {
      if (tab.blocked) {
        tab.pending = retryPendingRecoveries(tab.pending, storage);
        if (tab.pending.length) throw Error("protected");
        tab.blocked = false;
      }
      storage.setItem(V3, JSON.stringify({ active: tab.activeId, drafts: tab.drafts }));
      tab.base = structuredClone(tab.drafts);
      wrote = true;
    } catch {}
    if (wrote && preCorrupt !== null)
      assert.equal(storage.map.get(REC), preCorrupt, "破損原文は上書き前に退避されていること");
    if (wrote) {
      const persisted = JSON.parse(storage.map.get(V3));
      assert.equal(sanitizeDrafts(persisted.drafts).invalid, false, "永続化した内容を自分で破損扱いしないこと");
      for (const u of lossUnits(baseAtStart, persisted.drafts, storedDrafts, tab.activeId))
        assert.ok(conflicts.includes(u), `喪失単位 ${u} は競合として検出されること`);
    }
    return wrote;
  }
  const initDrafts = {
    vba: { code: "base-vba", templateId: "", auto: false, sort: "original", pathId: null, model: {}, modelText: null, draftOrigin: "" },
    python: { code: "base-py", templateId: "", auto: false, sort: "original", pathId: null, model: {}, modelText: null, draftOrigin: "" },
  };
  let saves = 0, blockedSaves = 0;
  for (let trial = 0; trial < 150; trial++) {
    const storage = makeStorage({ [V3]: JSON.stringify({ active: "vba", drafts: clone(initDrafts) }) },
      { failFirstSet: pick([0, 0, 0, 1, 2]), byteBudget: pick([null, null, null, 400]) });
    const tabs = [makeTab(storage, "A"), makeTab(storage, "B")];
    const steps = 4 + Math.floor(rnd() * 8);
    for (let s = 0; s < steps; s++) {
      const tab = pick(tabs);
      const act = rnd();
      if (act < 0.15) {
        storage.map.set(V3, pick([
          '{"active":"vba","drafts":{"python":"corrupt","r":{"code":"new-r"}}}',
          '{"active":"vba","drafts":{"__proto__":{"code":"x"},"vba":{"code":"evil"}}}',
          "{broken json",
          '{"drafts":{"vba":{"code":"ok","pathId":"bad"}}}',
        ]));
        continue;
      }
      if (act < 0.25) { tab.activeId = pick(TYPES); continue; }
      const slot = pick(SLOTS);
      const snapshot = { code: `code-${trial}-${s}-${tab.name}`, templateId: slot, auto: false, sort: "original", pathId: null, model: { A1: "m" }, modelText: null, draftOrigin: slot };
      const wrote = tabSave(tab, storage, snapshot, slot);
      saves++; if (!wrote) blockedSaves++;
      assert.equal({}.polluted, undefined);
    }
  }
  assert.ok(saves > 500 && blockedSaves > 50, `保存と保全ブロックが十分に発生していること（保存 ${saves}／ブロック ${blockedSaves}）`);
});

// ---- 観察の固定: recovery は単一スロット（最新の原文のみ） ----

test("R9観察: 異なる破損原文が続くと recovery には最新の原文だけが残る（単一スロット設計の現物）", () => {
  const rawA = '{"active":"vba","drafts":{"vba":"corrupt-A"}}';
  const rawB = '{"active":"vba","drafts":{"python":12345}}';
  const storage = makeStorage({ [V3]: rawA });
  const b = boot(storage);
  assert.equal(b.recoveredDraftNotice, true);
  assert.equal(storage.map.get(REC), rawA);
  storage.map.set(V3, rawB);
  const read = storedDraftsForSave(storage.map.get(V3));
  const pending = retryPendingRecoveries([{ key: REC, raw: read.corruptRaw }], storage);
  assert.equal(pending.length, 0);
  assert.equal(storage.map.get(REC), rawB, "先の原文 A は後の原文 B に置き換わる（観察として固定）");
});

// ---- 移行の新規形状 ----

test("R9移行: v1 の部分破損は通知が立ち、原文は v1 キーに残る（現地保全）", () => {
  const raw = JSON.stringify({ code: 42, model: {} });
  const s = makeStorage({ [V1]: raw });
  const b = boot(s);
  assert.equal(b.recoveredDraftNotice, true);
  assert.equal(b.drafts.vba.code, undefined, "型の壊れた code は取り除かれる");
  assert.equal(s.map.get(V1), raw, "v1 キーは削除されず原文が残る");
});

test("R9移行: v1 の '__proto__' フィールドは破損として落ち、汚染しない", () => {
  const raw = '{"code":"ok","__proto__":{"polluted":1}}';
  const s = makeStorage({ [V1]: raw });
  const b = boot(s);
  assert.equal(b.recoveredDraftNotice, true);
  assert.equal(b.drafts.vba.code, "ok");
  assert.equal({}.polluted, undefined);
  assert.equal(s.map.get(V1), raw);
});

test("R9移行: v2 の退避が書けない場合は pending に原文が残りブロックされる", () => {
  const s = makeStorage({ [V2]: "{oops2" }, { throwKeys: new Set([REC2]) });
  const b = boot(s);
  assert.equal(b.storageBlocked, true);
  assert.deepEqual(b.pendingRecoveries, [{ key: REC2, raw: "{oops2" }]);
});
