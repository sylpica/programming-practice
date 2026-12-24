// CONV-R3-STORAGE: 収束判定ラウンド第2試行（土台 b0511d9）の STORAGE-DATA
// レーン回帰テスト。第1試行で是正した F11 と統合バッチ44の裁定 (b)
// （adoptStoredCurrentSlot）が新ビルドでも保持されることを、起動ブロックの
// 実実行・save() 合成の純関数プローブ・ランダム化プロパティで固定する。
// あわせて decodeFile 境界・設定復旧・パス上限の告知を再固定する。
//
// 観測として記録する振る舞い（データ保全の不変条件だけを assert し、通知の
// 有無は固定しない。詳細は docs/audit/CONV-R3-STORAGE.md）:
//  - 残余経路（他タブが base に無いテンプレートを選択）: スロットの実データは
//    保全されるが、トップレベルの表示状態は保存側タブの表示へ寄り通知は出ない。
//  - 起源タブが自分の新規スロットを再保存すると "vba:X" の競合が発火する
//    （自分の旧編集が他タブ経由で stored に入ったものへの誤発火。実データは
//    自分の最新編集が勝つ）。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { decodeFile, MAX_FILE_BYTES } from "../js/import.js";
import {
  getLayoutSettings,
  setLayoutSettings,
  normalizeLayoutSettings,
  defaultLayoutSettings,
  LAYOUT_STORAGE_KEY,
} from "../js/core/layout.js";
import { getDefinition } from "../js/types/registry.js";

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

const { fileDraft, mergeActivePrevious, mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts, retryPendingRecoveries } =
  new Function(
    extractFunctions(appSource, [
      "fileDraft",
      "mergeActivePrevious",
      "mergeDraftsForSave",
      "adoptStoredCurrentSlot",
      "detectDraftConflicts",
      "retryPendingRecoveries",
    ]) +
      "\nreturn { fileDraft, mergeActivePrevious, mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts, retryPendingRecoveries };",
  )();

// ---------- 起動ブロックの実実行（F11(a) の保持） ----------
const pureFns = extractFunctions(appSource, [
  "isPlainRecord",
  "sanitizeDraftSnapshotFields",
  "sanitizeDrafts",
  "parseLegacyV2",
  "parseLegacyV1",
]);
const bootStart = appSource.indexOf("let drafts = {},");
const bootEndMarker = "let baseDrafts = structuredClone(drafts);";
const bootEnd = appSource.indexOf(bootEndMarker);
assert.ok(bootStart >= 0 && bootEnd > bootStart, "boot block markers");
const bootBlock = appSource.slice(bootStart, bootEnd + bootEndMarker.length);

function makeStorage(initial = {}, { throwOnGet = false, throwOnSetKeys = null } = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem(k) {
      if (throwOnGet) throw Error("storage unavailable");
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      if (throwOnSetKeys && throwOnSetKeys.has(k)) throw Error("QuotaExceededError");
      map.set(k, String(v));
    },
    removeItem(k) { map.delete(k); },
  };
}
function boot(storage) {
  const fn = new Function(
    "localStorage",
    `
    const getDefinition = (id) => ({ id: id || "vba" });
    let active = null;
    ${pureFns}
    ${bootBlock}
    return { drafts, active, storageBlocked, recoveredDraftNotice, pendingRecoveries, baseDrafts };
    `,
  );
  return fn(storage);
}
const goodEntry = { code: "Sub A()\nEnd Sub", templateId: "", byTemplate: {}, freeDraft: { code: "free" } };

test("conv-r3 boot: v3 全体破損（壊れJSON）で通知＋退避＋空起動", () => {
  const raw = "{bad json";
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), raw);
  assert.deepEqual(r.drafts, {});
  assert.equal(r.storageBlocked, false);
});
test("conv-r3 boot: v3 全体破損（drafts が配列）で通知＋退避", () => {
  const raw = JSON.stringify({ drafts: [], active: "vba" });
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), raw);
  assert.deepEqual(r.drafts, {});
});
test("conv-r3 boot: v3 全体破損（drafts キー無し）で通知＋退避", () => {
  const raw = JSON.stringify({ active: "vba" });
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), raw);
});
test("conv-r3 boot: v3 部分破損は通知＋正常エントリ保持＋破損エントリ除去", () => {
  const raw = JSON.stringify({ drafts: { vba: goodEntry, python: "string-entry" }, active: "vba" });
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(r.drafts.vba.code, goodEntry.code);
  assert.equal(r.drafts.python, undefined);
});
test("conv-r3 boot: v3 正常は通知なし・active 復元", () => {
  const raw = JSON.stringify({ drafts: { vba: goodEntry }, active: "vba" });
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(st.map.has("programming-practice-recovery-v3"), false);
  assert.equal(r.active.id, "vba");
  assert.deepEqual(r.baseDrafts, r.drafts);
});
test("conv-r3 boot: v2 全体破損のみで通知＋recovery-v2 退避", () => {
  const raw = "{bad v2";
  const st = makeStorage({ "macro-practice-v2": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v2"), raw);
  assert.deepEqual(r.drafts, {});
});
test("conv-r3 boot: v2 正常移行は通知なし", () => {
  const raw = JSON.stringify({ drafts: { vba: goodEntry }, active: "vba" });
  const st = makeStorage({ "macro-practice-v2": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(r.drafts.vba.code, goodEntry.code);
});
test("conv-r3 boot: v2 の型破損エントリで通知＋recovery-v2", () => {
  const raw = JSON.stringify({ drafts: { vba: "abc" }, active: "vba" });
  const st = makeStorage({ "macro-practice-v2": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(r.drafts.vba, undefined);
});
test("conv-r3 boot: v1 正常移行は通知なし", () => {
  const st = makeStorage({ "vba-practice-v1": JSON.stringify({ code: "v1 code" }) });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(r.drafts.vba.code, "v1 code");
});
test("conv-r3 boot: v1 の freeDraft.code 数値で通知＋freeDraft 除去", () => {
  const st = makeStorage({ "vba-practice-v1": JSON.stringify({ code: "ok", freeDraft: { code: 42 } }) });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(r.drafts.vba.code, "ok");
  assert.equal(r.drafts.vba.freeDraft, undefined);
});
test("conv-r3 boot: 退避失敗でも通知は立ち原文は pendingRecoveries に保全され storageBlocked", () => {
  const raw = "{bad json";
  const st = makeStorage(
    { "programming-practice-v3": raw },
    { throwOnSetKeys: new Set(["programming-practice-recovery-v3"]) },
  );
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(r.storageBlocked, true);
  assert.equal(r.pendingRecoveries.length, 1);
  assert.equal(r.pendingRecoveries[0].raw, raw);
});
test("conv-r3 boot: getItem 自体が例外なら storageBlocked で通知は立たない（劣化動作）", () => {
  const st = makeStorage({}, { throwOnGet: true });
  const r = boot(st);
  assert.equal(r.storageBlocked, true);
  assert.equal(r.recoveredDraftNotice, false);
  assert.deepEqual(r.drafts, {});
});

// ---------- save() 合成（F11(b)＋バッチ44 (b) の保持） ----------
const M1 = { A1: "m1" }, M2 = { A1: "m2" };
const slot = (code, over = {}) => ({
  code, templateId: "", auto: false, sort: "original", pathId: null,
  model: structuredClone(M1), modelText: null, draftOrigin: "", ...over,
});
const entry = (topCode, over = {}) => ({
  ...slot(topCode), byTemplate: {}, freeDraft: slot("free0"), ...over,
});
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
const snapOf = (s, draftKey = "") => ({ ...structuredClone(s), templateId: draftKey, draftOrigin: draftKey });

test("conv-r3 save T1: 未編集タブは他タブの freeDraft 編集を採用し競合なし（44-b）", () => {
  const base = { vba: entry("top0", { freeDraft: slot("既定文") }) };
  const stored = { vba: entry("topA", { freeDraft: slot("タブ1の編集") }) };
  const { final, conflicts } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("既定文")), "");
  assert.equal(final.vba.freeDraft.code, "タブ1の編集");
  assert.deepEqual(conflicts, []);
});
test("conv-r3 save T2: 未編集タブは他タブの byTemplate 編集を採用し競合なし（44-b）", () => {
  const base = { vba: entry("top0", { byTemplate: { t1: slot("雛形既定") } }) };
  const stored = { vba: entry("top0", { byTemplate: { t1: slot("タブ1の雛形編集") } }) };
  const { final, conflicts } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("雛形既定"), "t1"), "t1");
  assert.equal(final.vba.byTemplate.t1.code, "タブ1の雛形編集");
  assert.deepEqual(conflicts, []);
});
test("conv-r3 save T3: 両タブ同一スロット編集は後勝ち＋競合発火", () => {
  const base = { vba: entry("top0", { freeDraft: slot("v0") }) };
  const stored = { vba: entry("topA", { freeDraft: slot("vA") }) };
  const { final, conflicts } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("vB")), "");
  assert.equal(final.vba.freeDraft.code, "vB");
  assert.ok(conflicts.includes("vba:freeDraft"), JSON.stringify(conflicts));
});
test("conv-r3 save T4: 残余経路 — 他タブの新規スロット X の実データは保全される", () => {
  const base = { vba: entry("既定文", { freeDraft: slot("既定文") }) };
  const stored = {
    vba: entry("Xの編集", {
      templateId: "X", draftOrigin: "X",
      freeDraft: slot("既定文"),
      byTemplate: { X: slot("Xの編集", { templateId: "X", draftOrigin: "X" }) },
    }),
  };
  const { final } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("既定文")), "");
  assert.equal(final.vba.byTemplate?.X?.code, "Xの編集");
});
test("conv-r3 save T5: 起源タブの再保存で自分の最新編集が残る", () => {
  const base2 = { vba: entry("既定文", { freeDraft: slot("既定文") }) };
  const stored2 = {
    vba: entry("Xの編集", {
      templateId: "X", draftOrigin: "X",
      freeDraft: slot("既定文"),
      byTemplate: { X: slot("Xの編集", { templateId: "X", draftOrigin: "X" }) },
    }),
  };
  const afterTab2 = composeSave(base2, structuredClone(base2), stored2, "vba", snapOf(slot("既定文")), "").final;
  const base1 = { vba: entry("既定文", { freeDraft: slot("既定文") }) };
  const mine1 = {
    vba: entry("Xの編集2", {
      templateId: "X", draftOrigin: "X",
      freeDraft: slot("既定文"),
      byTemplate: { X: slot("Xの編集2", { templateId: "X", draftOrigin: "X" }) },
    }),
  };
  const { final } = composeSave(base1, mine1, { vba: afterTab2.vba }, "vba",
    snapOf(slot("Xの編集2", { templateId: "X", draftOrigin: "X" }), "X"), "X");
  assert.equal(final.vba.byTemplate?.X?.code, "Xの編集2");
});
test("conv-r3 save T6: 残余経路でもトップのモデルは stored から採用される", () => {
  const base = { vba: entry("既定文", { freeDraft: slot("既定文") }) };
  const stored = {
    vba: entry("Xの編集", {
      templateId: "X", draftOrigin: "X", model: structuredClone(M2),
      freeDraft: slot("既定文"),
      byTemplate: { X: slot("Xの編集", { templateId: "X", draftOrigin: "X", model: structuredClone(M2) }) },
    }),
  };
  const { final } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("既定文")), "");
  assert.deepEqual(final.vba.model, M2);
});
test("conv-r3 save T8: stored が null なら競合なし・例外なし", () => {
  const base = { vba: entry("top0", { freeDraft: slot("v0") }) };
  const { final, conflicts } = composeSave(base, structuredClone(base), null, "vba", snapOf(slot("vB")), "");
  assert.equal(final.vba.freeDraft.code, "vB");
  assert.deepEqual(conflicts, []);
});
test("conv-r3 save T9: 非アクティブ種類は片方編集で無言採用・両方編集で競合", () => {
  const base = { vba: entry("top0"), python: entry("p0") };
  const stored = { vba: entry("top0"), python: entry("pA") };
  const one = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("top0")), "");
  assert.equal(one.final.python.code, "pA");
  assert.deepEqual(one.conflicts, []);
  const mine2 = { vba: entry("top0"), python: entry("pB") };
  const two = composeSave(base, mine2, stored, "vba", snapOf(slot("top0")), "");
  assert.equal(two.final.python.code, "pB");
  assert.ok(two.conflicts.includes("python"), JSON.stringify(two.conflicts));
});

// プロパティA（過酷生成）: 保護単位の無言消失ゼロ。
test("conv-r3 save property A: 保護単位の無言消失ゼロ（1500反復）", () => {
  let seed = 20261121;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const CODES = ["", "A", "B", "C"];
  const MODELS = [{ A1: "m1" }, { A1: "m2" }, { A1: "m3" }];
  const randSlot = () => slot(pick(CODES), {
    auto: rnd() < 0.5, sort: pick(["original", "len"]), pathId: rnd() < 0.3 ? 1 : null,
    model: structuredClone(pick(MODELS)), modelText: rnd() < 0.3 ? '{"x":1}' : null,
  });
  const randEntry = () => {
    const e = entry(pick(CODES));
    e.freeDraft = randSlot();
    e.model = structuredClone(pick(MODELS));
    if (rnd() < 0.7) e.byTemplate.t1 = randSlot();
    if (rnd() < 0.5) e.byTemplate.t2 = randSlot();
    return e;
  };
  const mutateEntry = (e) => {
    const out = structuredClone(e);
    const mutateSlot = (s) => {
      if (!s) return s;
      const t = structuredClone(s);
      if (rnd() < 0.6) t.code = pick(CODES);
      if (rnd() < 0.4) t.model = structuredClone(pick(MODELS));
      if (rnd() < 0.3) t.modelText = rnd() < 0.5 ? '{"y":2}' : null;
      if (rnd() < 0.3) t.auto = !t.auto;
      if (rnd() < 0.2) t.sort = pick(["original", "len"]);
      if (rnd() < 0.2) t.pathId = rnd() < 0.5 ? 2 : null;
      return t;
    };
    if (rnd() < 0.5) out.code = pick(CODES);
    if (rnd() < 0.4) out.model = structuredClone(pick(MODELS));
    if (rnd() < 0.3) out.modelText = rnd() < 0.5 ? '{"y":2}' : null;
    out.freeDraft = mutateSlot(out.freeDraft);
    for (const k of Object.keys(out.byTemplate || {})) out.byTemplate[k] = mutateSlot(out.byTemplate[k]);
    if (rnd() < 0.25) out.byTemplate.t3 = randSlot();
    return out;
  };
  const eq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const units = (base, final, stored, activeId) => {
    const list = [];
    const ids = new Set([...Object.keys(base || {}), ...Object.keys(final || {}), ...Object.keys(stored || {})]);
    for (const id of ids) {
      if (id !== activeId) { list.push([id, base?.[id], final?.[id], stored?.[id]]); continue; }
      list.push([id + ":top",
        { model: base?.[id]?.model ?? null, modelText: base?.[id]?.modelText ?? null },
        { model: final?.[id]?.model ?? null, modelText: final?.[id]?.modelText ?? null },
        { model: stored?.[id]?.model ?? null, modelText: stored?.[id]?.modelText ?? null }]);
      list.push([id + ":freeDraft", base?.[id]?.freeDraft, final?.[id]?.freeDraft, stored?.[id]?.freeDraft]);
      const slots = new Set([...Object.keys(base?.[id]?.byTemplate || {}), ...Object.keys(final?.[id]?.byTemplate || {}), ...Object.keys(stored?.[id]?.byTemplate || {})]);
      for (const s of slots) list.push([id + ":" + s, base?.[id]?.byTemplate?.[s], final?.[id]?.byTemplate?.[s], stored?.[id]?.byTemplate?.[s]]);
    }
    return list;
  };
  let violations = 0;
  for (let i = 0; i < 1500; i++) {
    const base = { vba: randEntry(), python: randEntry() };
    const stored = { vba: mutateEntry(base.vba), python: mutateEntry(base.python) };
    const mine = { vba: mutateEntry(base.vba), python: mutateEntry(base.python) };
    const draftKey = pick(["", "t1", "t2"]);
    const curBaseSlot = draftKey ? base.vba.byTemplate[draftKey] : base.vba.freeDraft;
    const edited = rnd() < 0.5;
    const snapshot = snapOf(edited ? slot(pick(CODES), { model: structuredClone(pick(MODELS)) }) : (curBaseSlot || slot("")), draftKey);
    if (!edited && curBaseSlot) { snapshot.model = structuredClone(curBaseSlot.model); snapshot.modelText = curBaseSlot.modelText; }
    const out = composeSave(base, mine, stored, "vba", snapshot, draftKey);
    for (const [label, b, f, s] of units(base, out.final, stored, "vba")) {
      if (!eq(s, b) && !eq(f, s) && !out.conflicts.includes(label)) violations++;
    }
  }
  assert.equal(violations, 0);
});

// プロパティB'（忠実生成）: 両タブが同じ現在スロットを見ている通常運用では、
// 未編集タブの保存は stored を全面採用し競合ゼロ。エントリは fileDraft の
// 書き込み形（トップ＝現在スロットの鏡）を守って生成する。比較はキー順に
// 依存しない正規化で行う（アプリ内部の比較は JSON.stringify だが、生成経路が
// 決定的なため実データでキー順がずれることはない）。
test("conv-r3 save property B': 同一スロット通常運用で全面採用・競合ゼロ（1200反復）", () => {
  let seed = 987654321;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const CODES = ["", "A", "B", "C"];
  const MODELS = [{ A1: "m1" }, { A1: "m2" }, { A1: "m3" }];
  const canon = (v) => {
    if (v === null || typeof v !== "object") return JSON.stringify(v ?? null);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
  };
  const eq = (a, b) => canon(a ?? null) === canon(b ?? null);
  const randSlotData = () => ({
    code: pick(CODES), auto: rnd() < 0.5, sort: pick(["original", "len"]),
    pathId: rnd() < 0.3 ? 1 : null,
    model: structuredClone(pick(MODELS)), modelText: rnd() < 0.3 ? '{"x":1}' : null,
  });
  const buildEntry = () => {
    const slots = { "": randSlotData() };
    if (rnd() < 0.7) slots.t1 = randSlotData();
    if (rnd() < 0.5) slots.t2 = randSlotData();
    const current = pick(Object.keys(slots));
    const e = {
      ...structuredClone(slots[current]),
      templateId: current, draftOrigin: current,
      freeDraft: { ...structuredClone(slots[""]), templateId: "", draftOrigin: "" },
      byTemplate: {},
    };
    for (const k of ["t1", "t2"]) if (slots[k]) e.byTemplate[k] = { ...structuredClone(slots[k]), templateId: k, draftOrigin: k };
    return e;
  };
  const mutateDataOnly = (e) => {
    const out = structuredClone(e);
    const dataOf = (s) => { if (rnd() < 0.6) s.code = pick(CODES); if (rnd() < 0.4) s.model = structuredClone(pick(MODELS)); if (rnd() < 0.3) s.modelText = rnd() < 0.5 ? '{"y":2}' : null; };
    if (rnd() < 0.7) dataOf(out.freeDraft);
    for (const k of Object.keys(out.byTemplate || {})) if (rnd() < 0.5) dataOf(out.byTemplate[k]);
    if (rnd() < 0.2) out.byTemplate.t3 = { ...randSlotData(), templateId: "t3", draftOrigin: "t3" };
    const cur = pick(["", ...Object.keys(out.byTemplate || {})]);
    const curSlot = cur === "" ? out.freeDraft : out.byTemplate[cur];
    const { byTemplate, freeDraft, ...rest } = out;
    Object.assign(out, structuredClone(curSlot), { templateId: cur, draftOrigin: cur, byTemplate, freeDraft });
    return out;
  };
  const units = (base, final, stored, activeId) => {
    const list = [];
    const ids = new Set([...Object.keys(base || {}), ...Object.keys(final || {}), ...Object.keys(stored || {})]);
    for (const id of ids) {
      if (id !== activeId) { list.push([id, base?.[id], final?.[id], stored?.[id]]); continue; }
      list.push([id + ":top",
        { model: base?.[id]?.model ?? null, modelText: base?.[id]?.modelText ?? null },
        { model: final?.[id]?.model ?? null, modelText: final?.[id]?.modelText ?? null },
        { model: stored?.[id]?.model ?? null, modelText: stored?.[id]?.modelText ?? null }]);
      list.push([id + ":freeDraft", base?.[id]?.freeDraft, final?.[id]?.freeDraft, stored?.[id]?.freeDraft]);
      const slots = new Set([...Object.keys(base?.[id]?.byTemplate || {}), ...Object.keys(final?.[id]?.byTemplate || {}), ...Object.keys(stored?.[id]?.byTemplate || {})]);
      for (const s of slots) list.push([id + ":" + s, base?.[id]?.byTemplate?.[s], final?.[id]?.byTemplate?.[s], stored?.[id]?.byTemplate?.[s]]);
    }
    return list;
  };
  let violations = 0, sameSlot = 0;
  for (let i = 0; i < 1200; i++) {
    const base = { vba: buildEntry(), python: buildEntry() };
    const stored = { vba: mutateDataOnly(base.vba), python: mutateDataOnly(base.python) };
    const mine = structuredClone(base);
    const draftKey = base.vba.draftOrigin || "";
    if ((stored.vba.draftOrigin || "") !== draftKey) continue; // 別スロット観測は対象外（観察として報告）
    sameSlot++;
    const snapshot = {
      code: base.vba.code, templateId: base.vba.templateId, auto: base.vba.auto,
      sort: base.vba.sort, pathId: base.vba.pathId, model: structuredClone(base.vba.model),
      modelText: base.vba.modelText, draftOrigin: base.vba.draftOrigin,
    };
    const { final, conflicts } = composeSave(base, mine, stored, "vba", snapshot, draftKey);
    if (conflicts.length) violations++;
    for (const [, , f, s] of units(base, final, stored, "vba")) if (!eq(f, s)) violations++;
  }
  assert.ok(sameSlot > 300, "same-slot iterations too few: " + sameSlot);
  assert.equal(violations, 0);
});

// ---------- decodeFile 境界（第1試行18件＋追加の再固定） ----------
const enc = (s) => new TextEncoder().encode(s);
const bytes = (...arr) => new Uint8Array(arr);
function utf16(str, bom, littleEndian = true) {
  const out = [];
  if (bom) out.push(...(littleEndian ? [0xff, 0xfe] : [0xfe, 0xff]));
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (littleEndian) out.push(c & 0xff, c >> 8); else out.push(c >> 8, c & 0xff);
  }
  return new Uint8Array(out);
}
test("conv-r3 import: BOMなしUTF-16／UTF-32 は案内エラーで拒否", () => {
  assert.throws(() => decodeFile(utf16("AB", false), "a.txt"));
  assert.throws(() => decodeFile(utf16("AB", false, false), "a.txt"));
  assert.throws(() => decodeFile(bytes(0xff, 0xfe, 0x00, 0x00, 0x41, 0x00, 0x00, 0x00), "a.txt"));
  assert.throws(() => decodeFile(bytes(0x00, 0x00, 0xfe, 0xff, 0x00, 0x00, 0x00, 0x41), "a.txt"));
});
test("conv-r3 import: BOM付きUTF-16LE／BE は復号できる", () => {
  assert.equal(decodeFile(utf16("Sub Main()", true), "a.bas").text, "Sub Main()");
  assert.equal(decodeFile(utf16("Sub Main()", true, false), "a.bas").text, "Sub Main()");
});
test("conv-r3 import: 空ファイル・BOMのみは空文字、UTF-8 BOM は除去", () => {
  assert.equal(decodeFile(new Uint8Array(0), "a.txt").text, "");
  assert.equal(decodeFile(bytes(0xef, 0xbb, 0xbf), "a.txt").text, "");
  assert.equal(decodeFile(bytes(0xef, 0xbb, 0xbf, ...enc("abc")), "a.txt").text, "abc");
});
test("conv-r3 import: 拡張子詐称の拒否と正当な二重拡張子・大文字の受理", () => {
  assert.throws(() => decodeFile(enc("abc"), "a.csv"), /\.bas \/ \.txt/);
  assert.throws(() => decodeFile(enc("abc"), "a.txt.exe"));
  assert.equal(decodeFile(enc("abc"), "a.exe.txt").text, "abc");
  assert.equal(decodeFile(enc("abc"), "A.TXT").text, "abc");
  assert.throws(() => decodeFile(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00), "a.txt"));
});
test("conv-r3 import: サイズ境界（上限ちょうど受理／超過は種別ごとのエラー）", () => {
  assert.equal(decodeFile(enc("あ".repeat(100000)), "a.txt").text.length, 100000);
  const withBom = new Uint8Array(3 + 300000);
  withBom.set([0xef, 0xbb, 0xbf], 0);
  withBom.set(enc("あ".repeat(100000)), 3);
  assert.equal(withBom.byteLength, MAX_FILE_BYTES);
  assert.equal(decodeFile(withBom, "a.txt").text.length, 100000);
  assert.throws(() => decodeFile(new Uint8Array(MAX_FILE_BYTES + 1).fill(0x61), "a.txt"), /300KB/);
  assert.throws(() => decodeFile(enc("a".repeat(100001)), "a.txt"), /100000文字/);
  assert.equal(decodeFile(enc("a".repeat(100000)), "a.txt").text.length, 100000);
});
test("conv-r3 import: CP932 の復号・不正バイトの拒否・専用バイトの写像", () => {
  const jp = new Uint8Array([0x93, 0xfa, 0x96, 0x7b]); // 日本
  assert.equal(decodeFile(jp, "a.txt").text, "日本");
  assert.throws(() => decodeFile(bytes(0x82), "a.txt"));
  assert.equal(decodeFile(bytes(0xa0), "a.txt").text, "\uf8f0");
});
test("conv-r3 import: 制御文字の拒否（TAB／VT／FF は受理）と改行正規化", () => {
  assert.throws(() => decodeFile(bytes(0x61, 0x1b, 0x62), "a.txt"));
  assert.throws(() => decodeFile(bytes(0x61, 0x07, 0x62), "a.txt"));
  assert.throws(() => decodeFile(bytes(0x61, 0x00, 0x62), "a.txt"));
  assert.throws(() => decodeFile(bytes(0x61, 0x7f, 0x62), "a.txt"));
  assert.equal(decodeFile(bytes(0x61, 0x09, 0x0b, 0x0c, 0x62), "a.txt").text, "a\t\v\f b".replace(" ", ""));
  assert.equal(decodeFile(enc("a\r\nb\rc\nd"), "a.txt").text, "a\nb\nc\nd");
});

// ---------- 設定復旧・退避再試行 ----------
const fakeStorage = (initial = {}) => {
  const map = new Map(Object.entries(initial));
  return { map, getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
};
const throwingStorage = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("quota"); }, removeItem() { throw new Error("denied"); } };

test("conv-r3 settings: レイアウト破損は標準値へ復旧し例外を投げない", () => {
  const def = defaultLayoutSettings();
  assert.deepEqual(getLayoutSettings(fakeStorage()), def);
  assert.deepEqual(getLayoutSettings(fakeStorage({ [LAYOUT_STORAGE_KEY]: "{壊" })), def);
  assert.deepEqual(getLayoutSettings(fakeStorage({ [LAYOUT_STORAGE_KEY]: "[]" })), def);
  assert.deepEqual(getLayoutSettings(throwingStorage), def);
  const partial = normalizeLayoutSettings({ slots: { side: ["final", "unknown-panel", "final"], bottom: [] }, sideWidthPct: 999, bottomHeightPx: "x" });
  assert.deepEqual(partial.slots, { side: ["final", "used"], bottom: ["trace"] });
  assert.equal(partial.sideWidthPct, null);
  assert.ok(!("bottomHeightPx" in partial));
  assert.deepEqual(partial.panelHeightsPx, { editor: null, trace: null, final: null, chart: null, image: null });
  assert.equal(setLayoutSettings({ sideWidthPct: 30 }, throwingStorage).sideWidthPct, 30);
});
// バッチ52: モード破損の復旧テスト（getMode/setMode）は、簡易／高度モードの
// 廃止と js/core/mode.js の削除に伴い除去した。旧モード保存キーは
// アプリから読まれないため、破損値が残っていても動作に影響しない。
test("conv-r3 settings: retryPendingRecoveries は成功分を落とし失敗分だけ残す", () => {
  const good = fakeStorage();
  assert.equal(retryPendingRecoveries([{ key: "k1", raw: "v1" }], good).length, 0);
  assert.equal(good.map.get("k1"), "v1");
  assert.equal(retryPendingRecoveries([{ key: "k1", raw: "v1" }], throwingStorage).length, 1);
  const mixed = { getItem: () => null, setItem(k) { if (k === "bad") throw new Error("quota"); }, removeItem() {} };
  const rem = retryPendingRecoveries([{ key: "ok1", raw: "1" }, { key: "bad", raw: "2" }, { key: "ok2", raw: "3" }], mixed);
  assert.equal(rem.length, 1);
  assert.equal(rem[0].key, "bad");
  assert.equal(retryPendingRecoveries(null, good).length, 0);
});

// ---------- パス上限の告知（C-04） ----------
test("conv-r3 pathcap: Python の入力分岐連鎖は予算打ち切りを理由つきで告知する", async () => {
  const py = getDefinition("python");
  const code = Array.from({ length: 25 }, (_, i) => `v${i} = input()\nif v${i} == "a":\n    a = ${i}`).join("\n");
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  assert.equal(r.truncated, true);
  assert.ok(Array.isArray(r.reasons) && r.reasons.length > 0, JSON.stringify(r.reasons));
});
