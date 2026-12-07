// CONV-R2-STORAGE: F11（CLAUDE-R1）の是正に対する回帰テスト。
// (a) 保存データ全体が読めない場合も、部分破損と同じく通知フラグが立つこと
//     （起動ブロックの構造で固定する。実ブラウザでの表示は監査で確認済み）。
// (b) 複数タブで同じ下書き単位を編集した場合の競合検出 detectDraftConflicts。
//     save() の合成（mergeActivePrevious → fileDraft → mergeDraftsForSave）を
//     純関数のまま再現し、その最終形に対して検出を評価する。
// (c) 取込 decodeFile の未カバー境界（muse-cp932-import.test.js の範囲外）。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { decodeFile, MAX_FILE_BYTES } from "../js/import.js";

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
const { fileDraft, mergeActivePrevious, mergeDraftsForSave, detectDraftConflicts } =
  new Function(
    extractFunctions(appSource, [
      "fileDraft",
      "mergeActivePrevious",
      "mergeDraftsForSave",
      "detectDraftConflicts",
    ]) +
      "\nreturn { fileDraft, mergeActivePrevious, mergeDraftsForSave, detectDraftConflicts };",
  )();

// ---- (a) 起動時の全体破損でも通知フラグが立つこと ----
test("F11a: v3 load block sets the recovery notice flag on both partial and whole corruption", () => {
  const start = appSource.indexOf('localStorage.getItem("programming-practice-v3")');
  const end = appSource.indexOf("if (!Object.keys(drafts).length)");
  assert.ok(start >= 0 && end > start);
  const block = appSource.slice(start, end);
  const flags = block.match(/recoveredDraftNotice = true/g) || [];
  assert.ok(
    flags.length >= 2,
    "v3 block must set recoveredDraftNotice for partial (sanitize) and whole (catch) corruption, got " + flags.length,
  );
});

test("F11a: v2 migration block sets the recovery notice flag on whole corruption too", () => {
  const start = appSource.indexOf('localStorage.getItem("macro-practice-v2")');
  const end = appSource.indexOf("if (!drafts.vba)");
  assert.ok(start >= 0 && end > start);
  const block = appSource.slice(start, end);
  const flags = block.match(/recoveredDraftNotice = true/g) || [];
  assert.ok(
    flags.length >= 2,
    "v2 block must set recoveredDraftNotice for sanitized-invalid and recovery kinds, got " + flags.length,
  );
});

test("F11a: recovery notice wording covers whole corruption (no '一部')", () => {
  assert.ok(!htmlSource.includes("下書きの一部が壊れていたため"));
  assert.ok(htmlSource.includes("下書きが壊れていたため、原文を退避し"));
});

// ---- (b) 複数タブ競合の検出 ----
const M0 = { A1: "m0" };
const entry = (over = {}) => ({
  code: "",
  templateId: "",
  auto: false,
  sort: "def",
  pathId: null,
  model: structuredClone(M0),
  modelText: null,
  draftOrigin: "",
  byTemplate: {},
  ...over,
});
const snapshot = (over = {}) => ({
  code: "",
  templateId: "",
  auto: false,
  sort: "def",
  pathId: null,
  model: structuredClone(M0),
  modelText: null,
  draftOrigin: "",
  ...over,
});
// js/app.js save() の合成を再現する（アクティブ種類の格納→全体マージ→検出）。
function simulateSave(base, mine, stored, activeId, snap, draftKey) {
  const previous = mine[activeId] || {};
  const mergedBase = mergeActivePrevious(
    base[activeId],
    previous,
    stored?.[activeId],
  );
  const next = structuredClone(mine);
  next[activeId] = fileDraft(mergedBase, snap, draftKey);
  const final = mergeDraftsForSave(base, next, stored, activeId);
  return { final, conflicts: detectDraftConflicts(base, final, stored, activeId) };
}

test("F11b: same template slot edited in both tabs is detected", () => {
  const base = { vba: entry({ byTemplate: { t1: { code: "v0" } } }) };
  const stored = { vba: entry({ byTemplate: { t1: { code: "vA" } } }) };
  const mine = structuredClone(base);
  const { final, conflicts } = simulateSave(
    base, mine, stored, "vba",
    snapshot({ code: "vB", draftOrigin: "t1" }), "t1",
  );
  assert.equal(final.vba.byTemplate.t1.code, "vB"); // 後勝ち自体は従来どおり
  assert.ok(conflicts.includes("vba:t1"), JSON.stringify(conflicts));
  assert.ok(!conflicts.includes("vba:top"), JSON.stringify(conflicts));
});

test("F11b: different slots edited in the two tabs is not a conflict", () => {
  const base = { vba: entry({ byTemplate: { t1: { code: "v0" }, t2: { code: "w0" } } }) };
  const stored = { vba: entry({ byTemplate: { t1: { code: "v0" }, t2: { code: "wA" } } }) };
  const mine = structuredClone(base);
  const { final, conflicts } = simulateSave(
    base, mine, stored, "vba",
    snapshot({ code: "vB", draftOrigin: "t1" }), "t1",
  );
  assert.equal(final.vba.byTemplate.t1.code, "vB");
  assert.equal(final.vba.byTemplate.t2.code, "wA"); // 他タブの別スロットは残る
  assert.deepEqual(conflicts, []);
});

test("F11b: freeDraft edited in both tabs is detected", () => {
  const base = { vba: entry({ freeDraft: { code: "v0" } }) };
  const stored = { vba: entry({ freeDraft: { code: "vA" } }) };
  const mine = structuredClone(base);
  const { conflicts } = simulateSave(
    base, mine, stored, "vba",
    snapshot({ code: "vB" }), "",
  );
  assert.ok(conflicts.includes("vba:freeDraft"), JSON.stringify(conflicts));
});

test("F11b: model-only change by the other tab being rolled back is detected as :top", () => {
  const base = { vba: entry({ byTemplate: { t1: { code: "v0" } } }) };
  const stored = {
    vba: entry({ byTemplate: { t1: { code: "v0" } }, model: { A1: "mA" } }),
  };
  const mine = structuredClone(base);
  // このタブはコードもモデルも変えていない（古いモデルのまま保存が走る）。
  const { conflicts } = simulateSave(
    base, mine, stored, "vba",
    snapshot({ code: "v0", draftOrigin: "t1" }), "t1",
  );
  assert.ok(conflicts.includes("vba:top"), JSON.stringify(conflicts));
});

test("F11b: re-saving the restored (stale) slot over the other tab's edit is detected", () => {
  const base = { vba: entry({ byTemplate: { t1: { code: "v0" } } }) };
  const stored = { vba: entry({ byTemplate: { t1: { code: "vA" } } }) };
  const mine = structuredClone(base);
  const { final, conflicts } = simulateSave(
    base, mine, stored, "vba",
    snapshot({ code: "v0", draftOrigin: "t1" }), "t1",
  );
  assert.equal(final.vba.byTemplate.t1.code, "v0");
  assert.ok(conflicts.includes("vba:t1"), JSON.stringify(conflicts));
});

test("F11b: non-active type edited in both tabs is detected at entry granularity", () => {
  const base = { vba: entry(), python: entry({ code: "p0" }) };
  const stored = { vba: entry(), python: entry({ code: "pA" }) };
  const mine = { vba: entry(), python: entry({ code: "pB" }) };
  const { final, conflicts } = simulateSave(
    base, mine, stored, "vba",
    snapshot({ code: "" }), "",
  );
  assert.equal(final.python.code, "pB");
  assert.ok(conflicts.includes("python"), JSON.stringify(conflicts));
});

test("F11b: other tab's change to a type this tab did not touch is adopted silently (no conflict)", () => {
  const base = { vba: entry(), python: entry({ code: "p0" }) };
  const stored = { vba: entry(), python: entry({ code: "pA" }) };
  const mine = structuredClone(base);
  const { final, conflicts } = simulateSave(
    base, mine, stored, "vba",
    snapshot({ code: "" }), "",
  );
  assert.equal(final.python.code, "pA");
  assert.deepEqual(conflicts, []);
});

test("F11b: no conflict when storage could not be re-read, and none in single-tab flow", () => {
  const base = { vba: entry({ byTemplate: { t1: { code: "v0" } } }) };
  const mine = structuredClone(base);
  const noStored = simulateSave(base, mine, null, "vba", snapshot({ code: "vB", draftOrigin: "t1" }), "t1");
  assert.deepEqual(noStored.conflicts, []);
  const single = simulateSave(base, mine, structuredClone(base), "vba", snapshot({ code: "vB", draftOrigin: "t1" }), "t1");
  assert.deepEqual(single.conflicts, []);
});

test("F11b: conflict notice element and wiring exist", () => {
  assert.ok(htmlSource.includes('id="conflictNotice"'));
  assert.ok(appSource.includes('$("conflictNotice").hidden = false'));
  assert.ok(appSource.includes("detectDraftConflicts("));
});

// ---- (c) 取込の境界（既存 CP932 テストの範囲外） ----
const buf = (u8) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
test("import: BOM-less UTF-16 is rejected with the supported-encodings message", () => {
  const le = new Uint8Array([0x53, 0x00, 0x75, 0x00, 0x62, 0x00]);
  assert.throws(() => decodeFile(buf(le), "a.bas", [".bas", ".txt"]), /UTF-8、BOM付きUTF-16、CP932/);
});
test("import: UTF-32 (LE/BE with BOM) is rejected honestly", () => {
  const le = new Uint8Array([0xff, 0xfe, 0x00, 0x00, 0x41, 0x00, 0x00, 0x00]);
  assert.throws(() => decodeFile(buf(le), "a.txt", [".txt"]), /取り込めません|バイナリ/);
  const be = new Uint8Array([0x00, 0x00, 0xfe, 0xff, 0x00, 0x00, 0x00, 0x41]);
  assert.throws(() => decodeFile(buf(be), "a.txt", [".txt"]), /文字コードを判定できないか、バイナリ/);
});
test("import: empty file decodes to empty text (no throw)", () => {
  const r = decodeFile(new ArrayBuffer(0), "a.txt", [".txt"]);
  assert.equal(r.text, "");
});
test("import: binary bytes under a text extension are rejected", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  assert.throws(() => decodeFile(buf(png), "a.txt", [".txt"]), /文字コードを判定できないか、バイナリ/);
});
test("import: extension list is enforced per type and named in the error", () => {
  const text = new TextEncoder().encode("print(1)");
  assert.throws(() => decodeFile(buf(text), "a.py", [".bat", ".cmd"]), /\.bat \/ \.cmd ファイルを選んでください/);
});
test("import: byte limit boundary — at MAX the char limit reports, over MAX the byte limit reports", () => {
  const atMax = new Uint8Array(MAX_FILE_BYTES).fill(0x61);
  assert.throws(() => decodeFile(atMax.buffer, "a.txt", [".txt"]), /コードは100000文字以内/);
  const overMax = new Uint8Array(MAX_FILE_BYTES + 1).fill(0x61);
  assert.throws(() => decodeFile(overMax.buffer, "a.txt", [".txt"]), /ファイルは300KB以内/);
});
