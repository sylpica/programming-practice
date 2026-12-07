// CONV-R4-STORAGE: 収束判定ラウンド第3試行（土台 2500b18）の STORAGE-DATA
// レーン回帰テスト。第2試行で保持確認した F11 是正と統合バッチ44裁定 (b) が
// バッチ45ビルドでも保持されることを、save() 合成の純関数プローブと
// ランダム化プロパティ（第2試行と異なるシード）で再固定する。
// あわせて、バッチ45裁定 (v) の正確化した残余記述が現行ビルドの実挙動と
// 一字一句対応しているかを、記述の主張単位で検証する:
//  - 選択を介さない経路: スロット実データは和集合マージで保全され再選択で
//    復元可能。トップ表示状態 (code/templateId/draftOrigin) は通知なく
//    保存側タブの表示へ置き換わる。トップのモデルは adopt で stored から
//    採用される。検出単位はトップ=モデル対のみ (表示状態の置換では発火
//    しない)。合成関数は入力を変更しない (他タブのメモリ内状態に影響
//    しないことの単体レベルの対応)。
//  - テンプレート選択の実操作経路: 選択時の保存 (loadTemplate が draftKey
//    切替前に呼ぶ save()) の後、loadTemplate 自身が使う pickTemplateDraft
//    が他タブの最新スロット内容を返す (=エディタに復元される)。喪失なし。
//    競合通知は無条件には発火せず、モデル部分に差分がある場合に ":top"
//    として安全側に過剰発火する (実データは全て保全される)。
// 第2試行の観察2〜6も決定論的な合成で再固定する (いずれも欠陥でない):
//  観察2 起源タブの再保存で vba:X が誤発火するが最新編集が勝ち消失なし。
//  観察3 別スロット観測+自タブのモデル編集では vba:top が発火するが、
//        他タブのモデルはそのスロット内に保全される。
//  観察4 表示項目 (auto) のみの変更でも vba:freeDraft が発火し、コードは
//        保全される。
//  観察5 stored の drafts が空オブジェクトだと vba:top/vba:freeDraft が
//        誤発火する (アプリ自身の保存では到達しない端ケース)。
//  観察6 等値比較は JSON.stringify (キー順依存): キー順だけが違う stored
//        スロットは「変更あり」と判定され競合が発火する。通常のキー順
//        では発火しない。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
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

const M1 = { A1: "m1" }, M2 = { A1: "m2" }, M3 = { A1: "m3" };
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

// 他タブ (タブ1) が base に無いテンプレート X を選択・編集して保存した stored。
const storedWithX = (xModel = M1) => ({
  vba: entry("Xの編集", {
    templateId: "X", draftOrigin: "X", model: structuredClone(xModel),
    freeDraft: slot("既定文"),
    byTemplate: { X: slot("Xの編集", { templateId: "X", draftOrigin: "X", model: structuredClone(xModel) }) },
  }),
});
const basePlain = () => ({ vba: entry("既定文", { freeDraft: slot("既定文") }) });

// ---------- バッチ45裁定 (v) の文言と実挙動の一致 ----------

test("conv-r4 (v) 選択を介さない経路: スロット実データは保全され、トップ表示状態は通知なく保存側へ置き換わる", () => {
  const base = basePlain();
  const stored = storedWithX();
  const inputsBefore = structuredClone({ base, stored });
  const { final, conflicts } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("既定文")), "");
  // スロット実データは和集合マージで保全される (全フィールド一致)。
  assert.deepEqual(final.vba.byTemplate?.X, stored.vba.byTemplate.X);
  // 再選択で復元可能: loadTemplate が使う pickTemplateDraft が最新内容を返す。
  assert.equal(pickTemplateDraft(final.vba, "X")?.code, "Xの編集");
  // トップ表示状態は保存側タブの表示へ置き換わる。
  assert.equal(final.vba.code, "既定文");
  assert.equal(final.vba.templateId, "");
  assert.equal(final.vba.draftOrigin, "");
  // 通知は発火しない (検出単位はトップ=モデル対のみで、表示状態は対象外)。
  assert.deepEqual(conflicts, []);
  // 自タブの freeDraft 実データも保全される。
  assert.equal(final.vba.freeDraft.code, "既定文");
  // 合成関数は入力を変更しない (他タブのメモリ内状態に影響しない)。
  assert.deepEqual({ base, stored }, inputsBefore);
});

test("conv-r4 (v) 選択を介さない経路: トップのモデルは adopt で stored から採用され、それでも通知は出ない", () => {
  const base = basePlain();
  const stored = storedWithX(M3); // タブ1の X はモデル M3 で保存された
  const { final, conflicts } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("既定文")), "");
  assert.deepEqual(final.vba.model, M3);
  assert.deepEqual(final.vba.byTemplate?.X?.model, M3);
  assert.deepEqual(conflicts, []);
});

test("conv-r4 (v) 選択の実操作経路: 選択時の保存マージで他タブの最新スロット内容が復元され喪失はない", () => {
  // loadTemplate("X") は draftKey を切り替える前に save() を呼ぶ。その save は
  // 切替前の表示 (freeDraft) で行われるため、合成は V2 と同じ形になる。違いは
  // その後: loadTemplate は保存後の内存下書きから pickTemplateDraft で読む。
  const base = basePlain();
  const stored = storedWithX(M3);
  const { final, conflicts } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("既定文")), "");
  // エディタに復元される内容 = 他タブの最新スロット内容そのもの。
  const restored = pickTemplateDraft(final.vba, "X");
  assert.deepEqual(restored, stored.vba.byTemplate.X);
  // 喪失なし: タブ1のスロットも自タブの freeDraft も残る。
  assert.deepEqual(final.vba.byTemplate?.X, stored.vba.byTemplate.X);
  assert.equal(final.vba.freeDraft.code, "既定文");
  // 無条件には発火しない (発火はモデル部分の差分がある場合。次テスト)。
  assert.deepEqual(conflicts, []);
});

test("conv-r4 (v) 選択の実操作経路: モデル部分の差分があると喪失なしに :top が安全側に過剰発火する", () => {
  // タブ2は freeDraft でモデルを M2 に編集済み。タブ1は X (モデル M3) を保存済み。
  const base = basePlain();
  const stored = storedWithX(M3);
  const mine = { vba: entry("既定文", { model: structuredClone(M2), freeDraft: slot("既定文", { model: structuredClone(M2) }) }) };
  const { final, conflicts } = composeSave(base, mine, stored, "vba", snapOf(slot("既定文", { model: structuredClone(M2) })), "");
  // モデル部分の差分検出により :top が発火する。
  assert.ok(conflicts.includes("vba:top"), JSON.stringify(conflicts));
  // しかし実データの喪失はない: タブ1のモデルはスロット X 内に保全され、
  // 自タブのモデル編集も残る。
  assert.deepEqual(final.vba.byTemplate?.X, stored.vba.byTemplate.X);
  assert.deepEqual(final.vba.freeDraft.model, M2);
});

// ---------- 第2試行の観察2〜6の再固定 (いずれも欠陥でない) ----------

test("conv-r4 観察2: 起源タブの再保存で vba:X が誤発火するが自分の最新編集が勝ち消失はない", () => {
  const base2 = basePlain();
  const stored2 = storedWithX();
  const afterTab2 = composeSave(base2, structuredClone(base2), stored2, "vba", snapOf(slot("既定文")), "").final;
  const base1 = basePlain();
  const mine1 = {
    vba: entry("Xの編集2", {
      templateId: "X", draftOrigin: "X", freeDraft: slot("既定文"),
      byTemplate: { X: slot("Xの編集2", { templateId: "X", draftOrigin: "X" }) },
    }),
  };
  const { final, conflicts } = composeSave(base1, mine1, { vba: afterTab2.vba }, "vba",
    snapOf(slot("Xの編集2", { templateId: "X", draftOrigin: "X" }), "X"), "X");
  assert.ok(conflicts.includes("vba:X"), JSON.stringify(conflicts));
  assert.equal(final.vba.byTemplate?.X?.code, "Xの編集2");
});

test("conv-r4 観察4: 表示項目 (auto) のみの変更でも vba:freeDraft が発火しコードは保全される", () => {
  const base = { vba: entry("top0", { freeDraft: slot("v0") }) };
  const stored = { vba: entry("top0", { freeDraft: slot("v0", { auto: true }) }) };
  stored.vba.auto = true; // save() の書き込み形 (トップは現在スロットの鏡)
  const { final, conflicts } = composeSave(base, structuredClone(base), stored, "vba", snapOf(slot("v0")), "");
  assert.ok(conflicts.includes("vba:freeDraft"), JSON.stringify(conflicts));
  assert.equal(final.vba.freeDraft.code, "v0");
});

test("conv-r4 観察5: stored の drafts が空オブジェクトだと vba:top/vba:freeDraft が誤発火する (到達しない端ケース)", () => {
  const base = { vba: entry("top0", { freeDraft: slot("v0") }) };
  const { final, conflicts } = composeSave(base, structuredClone(base), {}, "vba", snapOf(slot("vB")), "");
  assert.ok(conflicts.includes("vba:top"), JSON.stringify(conflicts));
  assert.ok(conflicts.includes("vba:freeDraft"), JSON.stringify(conflicts));
  assert.equal(final.vba.freeDraft.code, "vB"); // 自分の保存内容自体は書かれる
});

test("conv-r4 観察6: 等値比較はキー順依存 — キー順だけ違う stored スロットは競合が発火し、通常順では発火しない", () => {
  const base = { vba: entry("top0", { freeDraft: slot("v0") }) };
  const reordered = JSON.parse('{"modelText":null,"model":{"A1":"m1"},"pathId":null,"sort":"original","auto":false,"templateId":"","draftOrigin":"","code":"v0"}');
  const storedReordered = { vba: entry("top0", { freeDraft: reordered }) };
  const r1 = composeSave(base, structuredClone(base), storedReordered, "vba", snapOf(slot("v0")), "");
  assert.ok(r1.conflicts.includes("vba:freeDraft"), JSON.stringify(r1.conflicts));
  const storedCanonical = { vba: entry("top0", { freeDraft: slot("v0") }) };
  const r2 = composeSave(base, structuredClone(base), storedCanonical, "vba", snapOf(slot("v0")), "");
  assert.deepEqual(r2.conflicts, []);
});

// ---------- プロパティ再実施 (第2試行と異なるシード) ----------

test("conv-r4 save property A: 保護単位の無言消失ゼロ（1500反復・別シード）", () => {
  let seed = 42424242;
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

test("conv-r4 save property B': 同一スロット通常運用で全面採用・競合ゼロ（1200反復・別シード）", () => {
  let seed = 1357924680;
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

// ---------- パス上限の告知 (C-04) ----------

test("conv-r4 pathcap: CloudFormation 入れ子マクロ直積は paths=2000 ちょうど＋理由つきで告知する", async () => {
  // CFN の変換探索には経路上限 (2000) とは別に壁時計 1200ms の保護
  // (cloudformation/index.js: performance.now() - start > 1200) があり、
  // 並行負荷下では保護側が先に発火して「変換の探索上限で停止しました」に
  // なる (土台 b0511d9 でも同一署名で再現する環境要因。第3試行で交互実行の
  // 対照測定済み)。そのため、試行ごとに「2000＋理由つき告知」または
  // 「壁時計保護の明示エラー」のどちらかだけを許し、誤答 (上限未満の
  // 無言打ち切り等) がないことと、少なくとも1回は完全な到達があることを
  // 固定する。
  const d = getDefinition("cloudformation");
  const code = JSON.stringify({ Items: Array.from({ length: 12 }, () => ({ "Fn::Transform": { Name: "B" } })) });
  let full = 0;
  for (let i = 0; i < 5 && !full; i++) {
    const m = structuredClone(d.model.defaults);
    m.macros.B = 'def handler(event, context):\n    x=input()\n    if x == "a":\n        f={"v":1}\n    else:\n        f={"v":2}\n    return {"requestId":event["requestId"],"status":"success","fragment":f}';
    const r = await d.simulate(code, m);
    if (r.error) {
      assert.equal(r.error.message, "変換の探索上限で停止しました", JSON.stringify(r.error));
      continue;
    }
    assert.equal(r.paths.length, 2000);
    assert.equal(r.truncated, true);
    assert.ok(Array.isArray(r.reasons) && r.reasons.some((x) => /変換経路の上限/.test(x)), JSON.stringify(r.reasons));
    full++;
  }
  assert.equal(full, 1, "2000-path cap with reason was never reached in 5 attempts");
});
