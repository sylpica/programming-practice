// バッチ105 Bクラスタ（UI家族）の回帰テスト。
// 対象: DUI-R33-02（使用中チップの修飾名解決と未解決の正直表示）、
// DUI-R33-01（example を持たない項目で空のコード枠を描画しない）、
// DUI-R33-03（全画面検索0件案内の交差ケースの文面）。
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
const { resolveReferenceName } = new Function(
  extractFunctions(appSource, ["resolveReferenceName"]) +
    "\nreturn { resolveReferenceName };",
)();

test("DUI-R33-02: 修飾名・無修飾名が項目名へ写像される", () => {
  const cpp = ["std::sort", "std::ranges::sort", "std::partial_sum", "std::vector::push_back", "std::begin", "std::accumulate"];
  assert.equal(resolveReferenceName("sort", cpp), "std::sort");
  assert.equal(resolveReferenceName("partial_sum", cpp), "std::partial_sum");
  assert.equal(resolveReferenceName("accumulate", cpp), "std::accumulate");
  assert.equal(resolveReferenceName("std::vector::push_back", cpp), "std::vector::push_back");
  const cs = ["String.Substring", "String.Split", "Enumerable.ToList"];
  assert.equal(resolveReferenceName("text.Substring", cs), "String.Substring");
  assert.equal(resolveReferenceName("csv.Split", cs), "String.Split");
  assert.equal(resolveReferenceName("scores.ToList", cs), "Enumerable.ToList");
  const js = ["Array.prototype.slice", "Array.prototype.indexOf", "String.prototype.trim"];
  assert.equal(resolveReferenceName("values.slice", js), "Array.prototype.slice");
  assert.equal(resolveReferenceName("padded.trim", js), "String.prototype.trim");
  const ahk = ["Array.Push", "Array.Length"];
  assert.equal(resolveReferenceName("scores.Push", ahk), "Array.Push");
});

test("DUI-R33-02: 棚卸し名（inventoryNames）経由でも項目へ写像される", () => {
  const js = ["Array.prototype.slice"];
  const inv = { "String.prototype.slice": "Array.prototype.slice", "String.prototype.indexOf": "Array.prototype.indexOf" };
  assert.equal(resolveReferenceName("text.slice", js, inv), "Array.prototype.slice");
  assert.equal(resolveReferenceName("text.indexOf", js, inv), "Array.prototype.indexOf");
});

test("DUI-R33-02: 曖昧な候補は推測で写像せず未解決のままにする", () => {
  const cpp = ["std::vector::begin", "std::string::begin", "std::map::begin"];
  assert.equal(resolveReferenceName("v.begin", cpp), null);
  const cs = ["List.Count", "Dictionary.Count", "Array.Count"];
  // セグメント数最小が同点で複数 -> 未解決
  assert.equal(resolveReferenceName("values.Count", ["List.Count", "Dictionary.Count"]), null);
  assert.equal(resolveReferenceName("length", ["Array.prototype.slice"]), null);
  assert.equal(resolveReferenceName("function", ["Array.prototype.slice"]), null);
});

test("DUI-R33-01: refArticle は example が無い項目で pre を出さない", () => {
  const src = extractFunctions(appSource, ["refArticle"]);
  assert.match(src, /r\.example \? \[el\("pre", r\.example\)\] : \[\]/);
  assert.ok(!src.includes("\n    el(\"pre\", r.example),\n"));
});

test("DUI-R33-02: updateUsed は未解決名を画面表示する分岐を持つ", () => {
  const src = extractFunctions(appSource, ["updateUsed"]);
  assert.match(src, /項目に対応付けできない参照：/);
  assert.match(src, /unresolved-refs/);
});

test("DUI-R33-03: fullRefs に交差ケースの正直な案内分岐がある", () => {
  const src = extractFunctions(appSource, ["fullRefs"]);
  const cross = src.indexOf("選択中の状態とレベルの組合せに該当する項目がありません。");
  const oldSecond = src.indexOf("選択中のレベルには該当する項目がありません。");
  assert.ok(cross >= 0, "交差分岐の文面がある");
  assert.ok(oldSecond > cross, "交差分岐が従来の第2分岐より前に評価される");
});
