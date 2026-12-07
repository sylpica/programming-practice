// CONV-R8-STORAGE: 収束判定ラウンド第7試行（土台 4f2e237＝修正バッチ49）の
// STORAGE レーン回帰テスト。
// 本ラウンドで発見・是正した欠陥:
//  - save() が保存直前に読み直した保存済み下書きの破損を、起動時と違う
//    扱いで黙って上書きしていた。読み直し経路（RG-86 の複数タブマージ＋
//    R7-50 の整復）では sanitizeDrafts の invalid フラグが捨てられ、
//    破損エントリは原文退避も通知もなく、整復済みの合成結果で上書き
//    されて消えていた。起動経路では同じ破損が「原文を recovery へ退避＋
//    通知＋保全完了まで上書きしない」契約（F11／S-N2）の対象であり、
//    保存経路だけ契約から漏れていた（キー＝第4試行・値＝第5試行・読み＝
//    第6試行の "__proto__" 家族と同根の、破損保全契約の兄弟表面）。
//    是正: 読み直し判定を純関数 storedDraftsForSave へ切り出し、破損が
//    あれば corruptRaw として返させ、save() は起動時と同じく
//    pendingRecoveries へ積んで保全完了まで通常保存へ進まないように
//    した。あわせて recoveryNotice の文面から起動時専用の「起動しました」
//    を外し、保存時に見つけた破損でも文面が真実を指すようにした。
// あわせて本ラウンドで新規形状として実施した観察の固定を含む:
//  移行カスケード（v3 が下書きゼロの場合に v2 が取り込まれる設計）の
//  現物、pickTemplateDraft の危険名 ID、draftOrigin の危険名の値の往復、
//  危険名の種類ID・スロットIDの保存合成、新規シードの性質ファズ。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const appSource = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const htmlSource = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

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
  mergeDraftsForSave, detectDraftConflicts, pickTemplateDraft,
  retryPendingRecoveries,
} = F;

// 起動ブロックの実実行ハーネス（第4〜第6試行と同型）。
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

const slot = (code, extra = {}) => ({ code, templateId: "", auto: false, sort: "original", pathId: null, model: { A1: "m" }, modelText: null, draftOrigin: "", ...extra });
const topEntry = (code, extra = {}) => ({ code, templateId: "", auto: false, sort: "original", pathId: null, model: {}, modelText: null, draftOrigin: "", ...extra });

// ---- 本ラウンドの欠陥の回帰: storedDraftsForSave の判定 ----

test("R8欠陥: 保存読み直しで破損エントリがあれば corruptRaw として原文が返る", () => {
  const raw = JSON.stringify({
    active: "vba",
    drafts: { vba: topEntry("ok"), python: "corrupt-string-entry", r: topEntry("other-tab-r") },
  });
  const read = storedDraftsForSave(raw);
  assert.equal(read.corruptRaw, raw);
  assert.equal(read.drafts.python, undefined, "破損エントリは整復で落ちる");
  assert.equal(read.drafts.vba.code, "ok");
  assert.equal(read.drafts.r.code, "other-tab-r", "正常な他タブのエントリは保持される");
});

test("R8欠陥: 項目単位の型破損（フィールドの型違い）でも corruptRaw が返る", () => {
  const raw = JSON.stringify({
    active: "vba",
    drafts: { vba: topEntry("ok", { pathId: "not-a-number" }) },
  });
  const read = storedDraftsForSave(raw);
  assert.equal(read.corruptRaw, raw);
  assert.equal(read.drafts.vba.code, "ok", "エントリ自体は項目を落として保持される");
  assert.equal(read.drafts.vba.pathId, undefined);
});

test("R8欠陥: JSON として読めない・形式が違う保存内容も corruptRaw になる（起動時の全体破損と同判定）", () => {
  for (const raw of ["{bad json", "[1,2,3]", "123", '"text"', "null", "true", '{"active":"vba"}', '{"drafts":[1]}', '{"drafts":null}']) {
    const read = storedDraftsForSave(raw);
    assert.equal(read.drafts, null, raw);
    assert.equal(read.corruptRaw, raw, raw);
  }
});

test("R8欠陥: '__proto__' 種類ID・値としての '__proto__' を含む保存内容も corruptRaw になる", () => {
  const withProtoId = '{"active":"vba","drafts":{"__proto__":{"code":"x"},"vba":' + JSON.stringify(topEntry("ok")) + "}}";
  assert.equal(storedDraftsForSave(withProtoId).corruptRaw, withProtoId);
  const withProtoValue = JSON.stringify({ active: "vba", drafts: { vba: topEntry("ok", { draftOrigin: "__proto__" }) } });
  assert.equal(storedDraftsForSave(withProtoValue).corruptRaw, withProtoValue);
});

test("R8欠陥: 破損が無ければ corruptRaw は null で、下書きが無い場合は両方 null", () => {
  const clean = JSON.stringify({ active: "vba", drafts: { vba: topEntry("ok") } });
  const read = storedDraftsForSave(clean);
  assert.equal(read.corruptRaw, null);
  assert.equal(read.drafts.vba.code, "ok");
  assert.deepEqual(storedDraftsForSave(null), { drafts: null, corruptRaw: null });
  assert.deepEqual(storedDraftsForSave(""), { drafts: null, corruptRaw: null });
  assert.deepEqual(storedDraftsForSave(undefined), { drafts: null, corruptRaw: null });
});

test("R8欠陥: 起動経路の破損判定と storedDraftsForSave の判定が一致する", () => {
  const cases = [
    "{bad json",
    "[1,2,3]",
    '{"active":"vba"}',
    JSON.stringify({ active: "vba", drafts: { python: "corrupt" } }),
    JSON.stringify({ active: "vba", drafts: { vba: topEntry("ok", { auto: "yes" }) } }),
    JSON.stringify({ active: "vba", drafts: { vba: topEntry("ok") } }),
    JSON.stringify({ active: "vba", drafts: {} }),
  ];
  for (const raw of cases) {
    const st = makeStorage({ "programming-practice-v3": raw });
    const b = boot(st);
    const read = storedDraftsForSave(raw);
    assert.equal(
      read.corruptRaw !== null,
      b.recoveredDraftNotice === true,
      "判定が一致しない: " + raw.slice(0, 60),
    );
    if (read.corruptRaw !== null)
      assert.equal(st.map.get("programming-practice-recovery-v3"), raw, "起動経路の退避先と原文が一致する");
  }
});

// ---- 本ラウンドの欠陥の回帰: save() の保全フロー（実ヘルパーの合成で再現） ----

// save() の制御フローを実ヘルパーでなぞるシミュレーション。
// save() 本体の配線（読み直し→保全キュー→再試行→成功するまで書かない）は
// 下のソース形状テストで固定する。
function simulateSave(storage, base, mine, activeId) {
  const read = storedDraftsForSave(storage.getItem("programming-practice-v3"));
  let pendingRecoveries = [];
  let storageBlocked = false;
  if (read.corruptRaw !== null) {
    if (!pendingRecoveries.some((p) => p.key === "programming-practice-recovery-v3" && p.raw === read.corruptRaw))
      pendingRecoveries = [...pendingRecoveries, { key: "programming-practice-recovery-v3", raw: read.corruptRaw }];
    storageBlocked = true;
  }
  let drafts = mergeDraftsForSave(base, mine, read.drafts, activeId);
  let wrote = false;
  try {
    if (storageBlocked) {
      pendingRecoveries = retryPendingRecoveries(pendingRecoveries, storage);
      if (pendingRecoveries.length) throw Error("保存データを保護しています");
      storageBlocked = false;
    }
    storage.setItem("programming-practice-v3", JSON.stringify({ active: activeId, drafts }));
    wrote = true;
  } catch {}
  return { wrote, pendingRecoveries, drafts };
}

test("R8欠陥: 保存時に見つけた破損は原文退避が済んでから上書きされる", () => {
  const corruptRaw = JSON.stringify({ active: "vba", drafts: { vba: topEntry("base"), python: "corrupt" } });
  const st = makeStorage({ "programming-practice-v3": corruptRaw });
  const base = { vba: topEntry("base") };
  const mine = { vba: topEntry("mine-edit") };
  const res = simulateSave(st, base, mine, "vba");
  assert.equal(res.wrote, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), corruptRaw, "破損した原文が退避されている");
  const written = JSON.parse(st.map.get("programming-practice-v3"));
  assert.equal(written.drafts.vba.code, "mine-edit");
  assert.equal(written.drafts.python, undefined, "破損エントリは書き戻されない");
});

test("R8欠陥: 退避が失敗する間は通常保存へ進まず、保存済み原文は上書きされない", () => {
  const corruptRaw = JSON.stringify({ active: "vba", drafts: { vba: topEntry("base"), python: "corrupt" } });
  const st = makeStorage({ "programming-practice-v3": corruptRaw }, { throwKeys: new Set(["programming-practice-recovery-v3"]) });
  const res = simulateSave(st, { vba: topEntry("base") }, { vba: topEntry("mine-edit") }, "vba");
  assert.equal(res.wrote, false, "保全できるまで書かない");
  assert.equal(res.pendingRecoveries.length, 1);
  assert.equal(st.map.get("programming-practice-v3"), corruptRaw, "原文がそのまま残る");
});

test("R8欠陥: save() 本体の配線（読み直し判定→通知→保全キュー→書込みの順序）", () => {
  const start = appSource.indexOf("function save() {");
  assert.ok(start >= 0);
  const block = appSource.slice(start, appSource.indexOf("function updateLines()", start));
  const readAt = block.indexOf("storedDraftsForSave(");
  const noticeAt = block.indexOf('$("recoveryNotice").hidden = false;', readAt);
  const queueAt = block.indexOf('key: "programming-practice-recovery-v3"', readAt);
  const writeAt = block.indexOf('localStorage.setItem(\n      "programming-practice-v3"');
  assert.ok(readAt >= 0, "save() が storedDraftsForSave を使っていない");
  assert.ok(noticeAt > readAt, "破損時に recoveryNotice を出していない");
  assert.ok(queueAt > readAt, "破損原文を pendingRecoveries へ積んでいない");
  assert.ok(writeAt > queueAt, "保全キューより先に v3 を書いている");
  assert.ok(block.includes("storageBlocked = true;"), "保全完了まで上書きしない gate が無い");
  assert.ok(!/pendingRecoveries\.push\(/.test(block), "S-N2 のピン（push は起動側の2箇所のみ）を壊している");
});

test("R8欠陥: recoveryNotice の文面は保存時に出しても真実を指す（起動専用文言の除去）", () => {
  assert.ok(htmlSource.includes("下書きが壊れていたため、原文を退避し、壊れた下書きを取り除きました"));
  assert.ok(!htmlSource.includes("取り除いて起動しました"));
});

// ---- 観察の固定: 移行カスケード（設計どおりの現物記録） ----

test("観察: v3 の下書きが整復で全て落ちた場合、v2 の下書きが取り込まれ、v3 原文は退避＋通知される", () => {
  const v3raw = JSON.stringify({ active: "python", drafts: { python: "corrupt-string-entry" } });
  const v2raw = JSON.stringify({ active: "r", drafts: { r: topEntry("v2-r-code") } });
  const st = makeStorage({ "programming-practice-v3": v3raw, "macro-practice-v2": v2raw });
  const b = boot(st);
  assert.equal(b.drafts.r?.code, "v2-r-code");
  assert.equal(b.recoveredDraftNotice, true);
  assert.equal(st.map.get("programming-practice-recovery-v3"), v3raw);
});

test("観察: v3 が下書きゼロで有効な場合も v2 が取り込まれ、破損通知は立たない", () => {
  const v3raw = JSON.stringify({ active: "python", drafts: {} });
  const v2raw = JSON.stringify({ active: "r", drafts: { r: topEntry("v2-r-code") } });
  const st = makeStorage({ "programming-practice-v3": v3raw, "macro-practice-v2": v2raw });
  const b = boot(st);
  assert.equal(b.drafts.r?.code, "v2-r-code");
  assert.equal(b.recoveredDraftNotice, false);
});

test("観察: v3 に下書きがあれば v2 は取り込まれず、vba が無ければ v1 が補う", () => {
  const v3raw = JSON.stringify({ active: "python", drafts: { python: topEntry("v3-py") } });
  const v2raw = JSON.stringify({ active: "r", drafts: { r: topEntry("v2-r-code") } });
  const v1raw = JSON.stringify(topEntry("v1-vba-code"));
  const st = makeStorage({ "programming-practice-v3": v3raw, "macro-practice-v2": v2raw, "vba-practice-v1": v1raw });
  const b = boot(st);
  assert.equal(b.drafts.r, undefined);
  assert.equal(b.drafts.python?.code, "v3-py");
  assert.equal(b.drafts.vba?.code, "v1-vba-code");
});

// ---- 新規形状の保持確認 ----

test("保持: pickTemplateDraft は危険名 ID で継承値を返さない", () => {
  const entry = { byTemplate: { t1: slot("real") } };
  for (const id of ["toString", "constructor", "hasOwnProperty", "valueOf", "__proto__", "__defineGetter__"])
    assert.equal(pickTemplateDraft(entry, id), null, id);
  assert.equal(pickTemplateDraft(entry, "t1")?.code, "real");
});

test("保持: draftOrigin の危険名の値（'__proto__' 以外）は逐語往復する", () => {
  for (const name of ["constructor", "toString", "hasOwnProperty", "__defineGetter__"]) {
    const raw = JSON.stringify({ active: "vba", drafts: { vba: topEntry("c-" + name, { draftOrigin: name, byTemplate: { [name]: slot("s-" + name, { draftOrigin: name }) } }) } });
    const st = makeStorage({ "programming-practice-v3": raw });
    const b = boot(st);
    assert.equal(b.drafts.vba?.draftOrigin, name, name);
    assert.equal(b.recoveredDraftNotice, false, name + ": 正当な値で通知が立たない");
    const filed = fileDraft(b.drafts.vba, slot("e-" + name, { draftOrigin: name }), name);
    assert.equal(pickTemplateDraft(filed, name)?.code, "e-" + name, name);
  }
  assert.equal(({}).polluted, undefined);
});

test("保持: 危険名の種類ID・スロットIDが保存合成で通常どおり扱われる", () => {
  for (const tid of ["toString", "constructor", "__defineGetter__"]) {
    const base = { vba: topEntry("b") };
    const mine = { vba: topEntry("m") };
    const stored = { vba: topEntry("b"), [tid]: topEntry("stored-" + tid) };
    const merged = mergeDraftsForSave(base, mine, stored, "vba");
    assert.equal(merged[tid]?.code, "stored-" + tid, tid);
    assert.deepEqual(detectDraftConflicts(base, merged, stored, "vba"), [], tid);
  }
});

test("保持: モデル内の入れ子 '__proto__' キーは汚染なく逐語往復する", () => {
  const modelJson = '{"__proto__": {"polluted": "yes"}, "A1": "x", "nested": {"__proto__": {"polluted2": 1}, "b": 2}}';
  const model = JSON.parse(modelJson);
  const snap = { code: "c", templateId: "", auto: false, sort: "original", pathId: null, model, modelText: modelJson, draftOrigin: "" };
  const filed = fileDraft({}, snap, "");
  const written = JSON.stringify({ active: "vba", drafts: { vba: filed } });
  const read = storedDraftsForSave(written);
  assert.equal(read.corruptRaw, null, "モデル内容は破損扱いしない");
  assert.equal(JSON.stringify(read.drafts.vba.freeDraft.model), JSON.stringify(model));
  assert.equal(({}).polluted, undefined);
  assert.equal(({}).polluted2, undefined);
});

// ---- 性質ファズ（新規シード 2026112207、抜粋版） ----

test("性質ファズ: 敵対的キー混入の保存合成で汚染・関数混入・無言消失がない", () => {
  let s = 2026112207 >>> 0;
  const rnd = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pickFrom = (arr) => arr[Math.floor(rnd() * arr.length)];
  const TYPE_IDS = ["vba", "python", "r", "toString", "constructor", "__defineGetter__", "unknown-x"];
  const SLOT_IDS = ["t1", "t2", "toString", "constructor", "__proto__", "prototype", "__lookupGetter__"];
  const ORIGINS = ["", "__proto__", "constructor", "t1", "toString"];
  const randSlot = () => {
    const r = rnd();
    if (r < 0.06) return "corrupt-string";
    if (r < 0.10) return [1, 2];
    if (r < 0.13) return null;
    const o = { code: "code-" + Math.floor(rnd() * 1e6), templateId: pickFrom(ORIGINS), auto: rnd() < 0.5, sort: "original", pathId: null, model: { A1: "m" }, modelText: null, draftOrigin: pickFrom(ORIGINS) };
    if (rnd() < 0.08) o.code = 42;
    return o;
  };
  const randEntry = () => {
    const r = rnd();
    if (r < 0.06) return "corrupt-string";
    if (r < 0.09) return [3];
    if (r < 0.11) return null;
    const e = { code: "top-" + Math.floor(rnd() * 1e6), templateId: pickFrom(ORIGINS), auto: false, sort: "original", pathId: null, model: {}, modelText: null, draftOrigin: pickFrom(ORIGINS) };
    if (rnd() < 0.6) { e.byTemplate = {}; for (const sid of SLOT_IDS) if (rnd() < 0.35) e.byTemplate[sid] = randSlot(); }
    if (rnd() < 0.4) e.freeDraft = randSlot();
    return e;
  };
  const randDrafts = () => {
    const d = {};
    for (const id of TYPE_IDS) if (rnd() < 0.55) d[id] = randEntry();
    if (rnd() < 0.2) d["__proto__"] = randEntry();
    return d;
  };
  const containsFunction = (v, seen = new Set()) => {
    if (typeof v === "function") return true;
    if (v && typeof v === "object") {
      if (seen.has(v)) return false;
      seen.add(v);
      for (const k of Object.keys(v)) if (containsFunction(v[k], seen)) return true;
    }
    return false;
  };
  for (let i = 0; i < 600; i++) {
    const rawJson = JSON.stringify({ active: "vba", drafts: randDrafts() });
    const read = storedDraftsForSave(rawJson);
    const sz1 = sanitizeDrafts(JSON.parse(rawJson).drafts);
    assert.equal(JSON.stringify(read.drafts), JSON.stringify(sz1.drafts), "i=" + i);
    const sz2 = sanitizeDrafts(sz1.drafts);
    assert.equal(sz2.invalid, false, "sanitize 冪等 i=" + i);
    assert.equal(JSON.stringify(sz2.drafts), JSON.stringify(sz1.drafts), "i=" + i);
    const base = sanitizeDrafts(randDrafts()).drafts;
    const mine = sanitizeDrafts(randDrafts()).drafts;
    const stored = sz1.drafts;
    const filed = fileDraft(
      mergeActivePrevious(base.vba, mine.vba || {}, stored.vba),
      { code: "edit-" + i, templateId: "", auto: true, sort: "original", pathId: null, model: {}, modelText: null, draftOrigin: pickFrom(ORIGINS) },
      pickFrom(["", "t1", "constructor"]),
    );
    let merged = mergeDraftsForSave(base, { ...mine, vba: filed }, stored, "vba");
    assert.equal(containsFunction(merged), false, "関数混入 i=" + i);
    assert.doesNotThrow(() => structuredClone(merged), "i=" + i);
    for (const id of Object.keys(stored)) {
      if (id === "vba") continue;
      if (JSON.stringify(mine[id] ?? null) === JSON.stringify(base[id] ?? null))
        assert.equal(JSON.stringify(merged[id] ?? null), JSON.stringify(stored[id]), "無言消失 " + id + " i=" + i);
    }
    assert.equal(({}).polluted, undefined, "汚染 i=" + i);
  }
});
