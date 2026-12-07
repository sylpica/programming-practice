// CONV-R5-STORAGE: 収束判定ラウンド第4試行（土台 7c347bd＝修正バッチ46）の
// STORAGE-DATA レーン回帰テスト。F11 是正とバッチ44裁定 (b)・バッチ45裁定 (v)
// がバッチ46ビルドでも保持されることを、save() 合成の性質テストを
// 第2・第3試行と重ならない新シードで再実施して固定する。
// プロパティA は第3試行から被覆を広げ、アクティブ種別を反復ごとに
// vba/python で交替させる（合成・単位抽出は activeId で一般化済み）。
// あわせて本ラウンドのフル監査で新規に回した角度の固定を含む:
//  - S-01: 実 save() の容量超過・ストレージ利用不可・保全優先の実測、
//    "__proto__" キーによるコンテナ汚染（本ラウンドで発見・是正した欠陥）。
//  - E-01: 退化した保存値・混在する旧形式・巨大値・退避キーの破損。
//  - E-10: 両タブ同一新規テンプレート作成、3タブ連鎖。
//  - D-12: 全17種の往復、種類跨ぎの同名テンプレート非漏洩。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { definitions, advancedOnlyDefinitions } from "../js/types/registry.js";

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

const { fileDraft, mergeActivePrevious, mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts, pickTemplateDraft } =
  new Function(
    extractFunctions(appSource, [
      "fileDraft",
      "mergeActivePrevious",
      "mergeDraftsForSave",
      "adoptStoredCurrentSlot",
      "detectDraftConflicts",
      "pickTemplateDraft",
    ]) +
      "\nreturn { fileDraft, mergeActivePrevious, mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts, pickTemplateDraft };",
  )();

const M1 = { A1: "m1" };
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

const units = (base, final, stored, activeId, canonEq) => {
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

// ---------- プロパティ再実施（第4試行の新シード） ----------

test("conv-r5 save property A: 保護単位の無言消失ゼロ（1500反復・新シード・アクティブ種別交替）", () => {
  let seed = 987654321;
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
  let violations = 0, activeCounts = { vba: 0, python: 0 };
  for (let i = 0; i < 1500; i++) {
    const base = { vba: randEntry(), python: randEntry() };
    const stored = { vba: mutateEntry(base.vba), python: mutateEntry(base.python) };
    const mine = { vba: mutateEntry(base.vba), python: mutateEntry(base.python) };
    const activeId = i % 2 === 0 ? "vba" : "python";
    activeCounts[activeId]++;
    const draftKey = pick(["", "t1", "t2"]);
    const curBaseSlot = draftKey ? base[activeId].byTemplate[draftKey] : base[activeId].freeDraft;
    const edited = rnd() < 0.5;
    const snapshot = snapOf(edited ? slot(pick(CODES), { model: structuredClone(pick(MODELS)) }) : (curBaseSlot || slot("")), draftKey);
    if (!edited && curBaseSlot) { snapshot.model = structuredClone(curBaseSlot.model); snapshot.modelText = curBaseSlot.modelText; }
    const out = composeSave(base, mine, stored, activeId, snapshot, draftKey);
    for (const [label, b, f, s] of units(base, out.final, stored, activeId)) {
      if (!eq(s, b) && !eq(f, s) && !out.conflicts.includes(label)) violations++;
    }
  }
  assert.ok(activeCounts.vba > 0 && activeCounts.python > 0);
  assert.equal(violations, 0);
});

test("conv-r5 save property B': 同一スロット通常運用で全面採用・競合ゼロ（1200反復・新シード）", () => {
  let seed = 246813579;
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
  let violations = 0, sameSlot = 0, diffSlotTopFires = 0;
  for (let i = 0; i < 1200; i++) {
    const base = { vba: buildEntry(), python: buildEntry() };
    const stored = { vba: mutateDataOnly(base.vba), python: mutateDataOnly(base.python) };
    const mine = structuredClone(base);
    const draftKey = base.vba.draftOrigin || "";
    const snapshot = {
      code: base.vba.code, templateId: base.vba.templateId, auto: base.vba.auto,
      sort: base.vba.sort, pathId: base.vba.pathId, model: structuredClone(base.vba.model),
      modelText: base.vba.modelText, draftOrigin: base.vba.draftOrigin,
    };
    const { final, conflicts } = composeSave(base, mine, stored, "vba", snapshot, draftKey);
    if ((stored.vba.draftOrigin || "") !== draftKey) {
      // 別スロット観測 (観察3): :top の保守的発火が起きうるが、他タブのモデルは
      // そのスロット内に保全されなければならない。
      if (conflicts.includes("vba:top")) diffSlotTopFires++;
      const storedCur = (stored.vba.draftOrigin || "") === "" ? stored.vba.freeDraft : stored.vba.byTemplate?.[stored.vba.draftOrigin];
      const finalCur = (stored.vba.draftOrigin || "") === "" ? final.vba.freeDraft : final.vba.byTemplate?.[stored.vba.draftOrigin];
      assert.deepEqual(finalCur?.model, storedCur?.model);
      continue;
    }
    sameSlot++;
    if (conflicts.length) violations++;
    for (const [, , f, s] of units(base, final, stored, "vba")) if (!eq(f, s)) violations++;
  }
  assert.ok(sameSlot > 300, "same-slot iterations too few: " + sameSlot);
  assert.equal(violations, 0);
  // 観察3の再現自体も確認する (別スロット観測で :top 発火が実際に起きる)。
  assert.ok(diffSlotTopFires > 0, "observation 3 (:top fire on different-slot viewing) did not reproduce");
});

// ---------- 裁定(v) 発火条件の追加形状（複合キーのモデル） ----------

test("conv-r5 (v) 発火条件: 複合キーのモデル差分でも :top が発火し、実データは保全される", () => {
  const Mx = { A1: "m1", B2: "x" }, My = { A1: "m1", B2: "y" };
  const base = { vba: entry("既定文", { freeDraft: slot("既定文") }) };
  const stored = {
    vba: entry("Xの編集", {
      templateId: "X", draftOrigin: "X", model: structuredClone(My),
      freeDraft: slot("既定文"),
      byTemplate: { X: slot("Xの編集", { templateId: "X", draftOrigin: "X", model: structuredClone(My) }) },
    }),
  };
  const mine = { vba: entry("既定文", { model: structuredClone(Mx), freeDraft: slot("既定文", { model: structuredClone(Mx) }) }) };
  const { final, conflicts } = composeSave(base, mine, stored, "vba", snapOf(slot("既定文", { model: structuredClone(Mx) })), "");
  assert.ok(conflicts.includes("vba:top"), JSON.stringify(conflicts));
  assert.deepEqual(final.vba.byTemplate?.X, stored.vba.byTemplate.X);
  assert.deepEqual(pickTemplateDraft(final.vba, "X"), stored.vba.byTemplate.X);
});

// ---------- 起動ブロックの実実行ハーネス（S-01／E-01 の新鮮形状） ----------

const bootPureFns = extractFunctions(appSource, [
  "isPlainRecord",
  "sanitizeDraftSnapshotFields",
  "sanitizeDrafts",
  "parseLegacyV2",
  "parseLegacyV1",
]);
const bootStart = appSource.indexOf("let drafts = {},");
const bootEndMarker = "let baseDrafts = structuredClone(drafts);";
const bootBlock = appSource.slice(bootStart, appSource.indexOf(bootEndMarker) + bootEndMarker.length);

function makeStorage(initial = {}, opts = {}) {
  const map = new Map(Object.entries(initial));
  const state = { throwOnGet: !!opts.throwOnGet, throwAllSet: !!opts.throwAllSet, throwKeys: opts.throwKeys || null };
  return {
    map, state,
    getItem(k) { if (state.throwOnGet) throw Error("unavailable"); return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { if (state.throwAllSet || state.throwKeys?.has(k)) throw Error("QuotaExceededError"); map.set(k, String(v)); },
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
const goodEntry = { code: "Sub A()\nEnd Sub", templateId: "", byTemplate: {}, freeDraft: { code: "free" } };

test("conv-r5 S-01: 種類キー \"__proto__\" は破損として落ち、幽霊下書きもプロトタイプ差し替えも起きない", () => {
  const raw = '{"drafts":{"__proto__":{"vba":{"code":"INJECTED","templateId":"","byTemplate":{},"freeDraft":{"code":"INJFREE"}}},"python":' +
    JSON.stringify(goodEntry) + '},"active":"python"}';
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  // 破損として扱われ、通知＋原文退避が立つ（無言で通らない）。
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), raw);
  // 幽霊下書きは現れない。正常な種類はそのまま復元される。
  assert.equal(r.drafts.vba, undefined);
  assert.equal(r.drafts.python.code, goodEntry.code);
  assert.deepEqual(Object.keys(r.drafts), ["python"]);
  // コンテナのプロトタイプも Object.prototype のまま。
  assert.equal(Object.getPrototypeOf(r.drafts), Object.prototype);
  assert.equal({}.vba, undefined);
  assert.equal({}.code, undefined);
});

test("conv-r5 S-01: テンプレートキー \"__proto__\" は破損として落ち、byTemplate のプロトタイプも差し替わらない", () => {
  const raw2 = '{"drafts":{"vba":{"code":"top","templateId":"","freeDraft":{"code":"f"},"byTemplate":{"__proto__":{"code":"SLOTINJ"},"real":{"code":"REAL"}}}},"active":"vba"}';
  const st = makeStorage({ "programming-practice-v3": raw2 });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), raw2);
  const bt = r.drafts.vba.byTemplate;
  assert.deepEqual(Object.keys(bt), ["real"]);
  assert.equal(bt.real.code, "REAL");
  assert.equal(bt.code, undefined);
  assert.equal(Object.getPrototypeOf(bt), Object.prototype);
  assert.equal(r.drafts.vba.code, "top");
});

test("conv-r5 S-01 対照: 種類キー \"constructor\" は通常の自有キーとして保持され通知も立たない", () => {
  const raw = '{"drafts":{"constructor":{"code":"CTOR"},"python":' + JSON.stringify(goodEntry) + '},"active":"python"}';
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(r.drafts.constructor.code, "CTOR");
  assert.equal(Object.getPrototypeOf(r.drafts), Object.prototype);
});

test("conv-r5 E-01: 退化した保存値（null／配列／数値／文字列）は全体破損として退避＋通知で起動する", () => {
  for (const raw of ["null", "[]", "42", '"str"', "true"]) {
    const st = makeStorage({ "programming-practice-v3": raw });
    const r = boot(st);
    assert.equal(r.recoveredDraftNotice, true, raw);
    assert.equal(st.map.get("programming-practice-recovery-v3"), raw, raw);
    assert.deepEqual(r.drafts, {}, raw);
  }
  // 空文字は「保存なし」と等価で、通知なく空起動する。
  const st = makeStorage({ "programming-practice-v3": "" });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, false);
  assert.deepEqual(r.drafts, {});
});

test("conv-r5 E-01: 旧形式の混在 — v2 に無い種類は v1 が補い、v2 にある種類では v1 は使われない", () => {
  const st = makeStorage({
    "macro-practice-v2": JSON.stringify({ drafts: { python: { code: "py2", templateId: "", byTemplate: {}, freeDraft: { code: "pf" } } }, active: "python" }),
    "vba-practice-v1": JSON.stringify({ code: "v1 code" }),
  });
  const r = boot(st);
  assert.equal(r.drafts.python.code, "py2");
  assert.equal(r.drafts.vba.code, "v1 code");
  assert.equal(r.recoveredDraftNotice, false);
  const st2 = makeStorage({
    "macro-practice-v2": JSON.stringify({ drafts: { vba: goodEntry }, active: "vba" }),
    "vba-practice-v1": JSON.stringify({ code: "v1 code" }),
  });
  const r2 = boot(st2);
  assert.equal(r2.drafts.vba.code, goodEntry.code);
});

test("conv-r5 E-01: 未知の種類IDのエントリは前方互換として保持され、巨大なコードも逐語で復元される", () => {
  const big = "x".repeat(1_000_000);
  const raw = JSON.stringify({
    drafts: {
      unknownlang: { code: "U", templateId: "", byTemplate: {}, freeDraft: { code: "uf" } },
      vba: { ...goodEntry, code: big },
    },
    active: "vba",
  });
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(r.drafts.unknownlang.code, "U");
  assert.equal(r.drafts.vba.code.length, 1_000_000);
  assert.equal(r.drafts.vba.code, big);
});

test("conv-r5 E-01: 敵対的な文字列（HTML片・絵文字・CRLF・NUL）も下書きとして逐語で往復する", () => {
  const tricky = '<script>alert(1)</script>\r\n🙂\u0000"quoted"';
  const raw = JSON.stringify({ drafts: { vba: { ...goodEntry, code: tricky } }, active: "vba" });
  const st = makeStorage({ "programming-practice-v3": raw });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(r.drafts.vba.code, tricky);
});

test("conv-r5 E-01: 退避キーの中身が壊れていても正常な起動には影響せず、全体破損は再起動でも冪等に通知される", () => {
  const st = makeStorage({
    "programming-practice-v3": JSON.stringify({ drafts: { vba: goodEntry }, active: "vba" }),
    "programming-practice-recovery-v3": "{garbage",
  });
  const r = boot(st);
  assert.equal(r.recoveredDraftNotice, false);
  assert.equal(r.drafts.vba.code, goodEntry.code);
  const st2 = makeStorage({ "programming-practice-v3": "{bad" });
  assert.equal(boot(st2).recoveredDraftNotice, true);
  assert.equal(boot(st2).recoveredDraftNotice, true);
  assert.equal(st2.map.get("programming-practice-recovery-v3"), "{bad");
});

// ---------- 実 save() の堅牢性（S-01） ----------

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
    return {
      save, els,
      get drafts() { return drafts; },
      get baseDrafts() { return baseDrafts; },
      get storageBlocked() { return storageBlocked; },
    };
    `,
  );
  return fn(storage, $, els);
}
const seedEntry = {
  code: "ORIGINAL", templateId: "", byTemplate: {}, freeDraft: { code: "ORIGINAL" },
  model: { A1: "m" }, modelText: null, auto: false, sort: "original", pathId: null, draftOrigin: "",
};

test("conv-r5 S-01 save: 容量超過では例外を漏らさず通知し、編集はメモリに残り、回復後の再保存で永続化される", () => {
  const seedRaw = JSON.stringify({ drafts: { vba: seedEntry }, active: "vba" });
  const st = makeStorage({ "programming-practice-v3": seedRaw }, { throwKeys: new Set(["programming-practice-v3"]) });
  const s = makeSession(st, "EDITED");
  s.save(); // 例外が漏れればここでテストが落ちる
  assert.equal(s.els.storageNotice.hidden, false);
  assert.equal(s.drafts.vba.code, "EDITED");
  assert.equal(s.drafts.vba.freeDraft.code, "EDITED");
  assert.equal(s.baseDrafts.vba.code, "ORIGINAL");
  assert.equal(JSON.parse(st.map.get("programming-practice-v3")).drafts.vba.code, "ORIGINAL");
  st.state.throwKeys = null;
  s.save();
  assert.equal(JSON.parse(st.map.get("programming-practice-v3")).drafts.vba.code, "EDITED");
  assert.equal(s.els.storageNotice.hidden, true);
  assert.equal(s.baseDrafts.vba.code, "EDITED");
});

test("conv-r5 S-01 save: ストレージが全面的に利用不可でも通知して劣化し、編集はメモリに保持される", () => {
  const st = makeStorage({}, { throwOnGet: true, throwAllSet: true });
  const s = makeSession(st, "EDITED2");
  assert.equal(s.storageBlocked, true);
  s.save();
  assert.equal(s.els.storageNotice.hidden, false);
  assert.equal(s.drafts.vba.code, "EDITED2");
});

test("conv-r5 S-01 save: 退避が済むまでは破損した原文を上書きせず、退避成功後に初めて保存する", () => {
  const st = makeStorage({ "programming-practice-v3": "{bad json" }, { throwKeys: new Set(["programming-practice-recovery-v3"]) });
  const s = makeSession(st, "NEWEDIT");
  assert.equal(s.storageBlocked, true);
  s.save();
  assert.equal(st.map.get("programming-practice-v3"), "{bad json");
  assert.equal(s.els.storageNotice.hidden, false);
  st.state.throwKeys = null;
  s.save();
  assert.equal(st.map.get("programming-practice-recovery-v3"), "{bad json");
  assert.equal(JSON.parse(st.map.get("programming-practice-v3")).drafts.vba.code, "NEWEDIT");
});

// ---------- E-10 の新鮮形状 ----------

test("conv-r5 E-10: 両タブが同じ新規テンプレートを作成すると後勝ち＋競合が発火し、無言消失にならない", () => {
  const base = { vba: entry("top0", { freeDraft: slot("既定文") }) };
  const stored = { vba: entry("T1", { templateId: "X", draftOrigin: "X", byTemplate: { X: slot("T1", { templateId: "X", draftOrigin: "X" }) }, freeDraft: slot("既定文") }) };
  const mine = { vba: entry("T2", { templateId: "X", draftOrigin: "X", byTemplate: { X: slot("T2", { templateId: "X", draftOrigin: "X" }) }, freeDraft: slot("既定文") }) };
  // X を表示中に保存する形
  const viewing = composeSave(base, mine, stored, "vba", snapOf(slot("T2", { templateId: "X", draftOrigin: "X" }), "X"), "X");
  assert.equal(viewing.final.vba.byTemplate?.X?.code, "T2");
  assert.ok(viewing.conflicts.includes("vba:X"), JSON.stringify(viewing.conflicts));
  // freeDraft 表示中に保存する形でも同じ
  const mine2 = { vba: entry("top0", { byTemplate: { X: slot("T2", { templateId: "X", draftOrigin: "X" }) }, freeDraft: slot("既定文") }) };
  const notViewing = composeSave(base, mine2, stored, "vba", snapOf(slot("既定文")), "");
  assert.equal(notViewing.final.vba.byTemplate?.X?.code, "T2");
  assert.ok(notViewing.conflicts.includes("vba:X"), JSON.stringify(notViewing.conflicts));
});

test("conv-r5 E-10: 3タブ連鎖でも各タブの編集は保全されるか、失われる場合は競合が発火する", () => {
  const base = { vba: entry("top0", { freeDraft: slot("F0"), byTemplate: { t1: slot("S0", { templateId: "t1", draftOrigin: "t1" }) } }) };
  const stored1 = composeSave(base, structuredClone(base), null, "vba", snapOf(slot("A")), "").final;
  const r2 = composeSave(base, structuredClone(base), stored1, "vba", snapOf(slot("B", { templateId: "t1", draftOrigin: "t1" }), "t1"), "t1");
  assert.equal(r2.final.vba.freeDraft.code, "A"); // タブ1の編集を採用
  assert.deepEqual(r2.conflicts, []);
  const r3 = composeSave(base, structuredClone(base), r2.final, "vba", snapOf(slot("C")), "");
  assert.equal(r3.final.vba.byTemplate?.t1?.code, "B"); // タブ2の編集は保全
  assert.equal(r3.final.vba.freeDraft.code, "C"); // タブ3が後勝ち
  assert.ok(r3.conflicts.includes("vba:freeDraft"), JSON.stringify(r3.conflicts)); // タブ1の A の喪失は通知される
});

// ---------- D-12 の新鮮形状 ----------

test("conv-r5 D-12: 全17種で他タブの新規スロットが往復復元され、他種は stored を採用し、キーは混ざらない", () => {
  const ids = [...definitions, ...advancedOnlyDefinitions].map((d) => d.id);
  assert.equal(ids.length, 17);
  for (const id of ids) {
    const base = { [id]: entry("top0", { freeDraft: slot("既定文") }), other: entry("o0") };
    const stored = { [id]: entry("top0", { freeDraft: slot("既定文"), byTemplate: { X: slot("他タブのX", { templateId: "X", draftOrigin: "X" }) } }), other: entry("o1") };
    const { final, conflicts } = composeSave(base, structuredClone(base), stored, id, snapOf(slot("既定文")), "");
    assert.equal(pickTemplateDraft(final[id], "X")?.code, "他タブのX", id);
    assert.equal(final.other?.code, "o1", id);
    assert.deepEqual(Object.keys(final).sort(), ["other", id].sort(), id);
    assert.deepEqual(conflicts, [], id);
  }
});

test("conv-r5 D-12: 種類跨ぎの同名テンプレートは互いに漏洩しない", () => {
  const base = { vba: entry("v0"), python: entry("p0") };
  const stored = { vba: entry("v0"), python: entry("p0", { byTemplate: { t1: slot("PY-T1", { templateId: "t1", draftOrigin: "t1" }) } }) };
  const mine = { vba: entry("v0", { byTemplate: { t1: slot("VBA-T1", { templateId: "t1", draftOrigin: "t1" }) } }), python: entry("p0") };
  const { final } = composeSave(base, mine, stored, "vba", snapOf(slot("VBA-T1", { templateId: "t1", draftOrigin: "t1" }), "t1"), "t1");
  assert.equal(final.vba.byTemplate?.t1?.code, "VBA-T1");
  assert.equal(final.python.byTemplate?.t1?.code, "PY-T1");
});
