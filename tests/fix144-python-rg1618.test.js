/* 修正バッチ144 RG-1618 回帰テスト：python `open` の高度 override が
 * example を `open("memo.txt")` に差し替えたのに expected を指定せず、
 * 合成で基礎の expected `hello` が残存していた（当該例では決して出力
 * されない値）。全列挙の結果、example 差し替え＋expected 継承の組は
 * 全種類で python の open（不正）と str.format（正しい：継承 expected
 * `2 + 3 = 5` が新 example でも成立）の2件のみで、全59 override に
 * null 値は0件だった。したがって一般則（example 差し替え時に
 * expected を落とす）は正しい組を壊すため採らず、override の null
 * 指定を「継承キーの明示削除」とする仕組みで是正する（mergeCatalog
 * の (b)）。削除は problems へ記録しない（無言の明示削除。F-02 ピン
 * が problems [] を併記しているため）。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import {
  loadAdvanced,
  clearAdvancedCache,
} from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

// ---- mergeCatalog の null 削除意味論（単体） ----

function makeBase() {
  return {
    reference: [
      {
        name: "fn()",
        summary: "base の要約",
        example: "print(fn())",
        expected: "hello",
        supported: true,
      },
      { name: "otherFn()", summary: "もう1件", supported: true },
    ],
    templates: [{ id: "tpl-base", title: "base テンプレート" }],
    glossary: [["基本用語", "base の定義"]],
  };
}

test("RG-1618 (i): override の null 指定キーが合成項目から消える", () => {
  const merged = mergeCatalog(makeBase(), {
    referenceOverrides: [
      { name: "fn()", example: "fn('memo.txt')", expected: null },
    ],
  });
  const item = merged.reference[0];
  assert.equal(item.example, "fn('memo.txt')");
  assert.equal(item.expected, undefined);
  assert.ok(!("expected" in item), "expected キー自体が存在しないこと");
  assert.deepEqual(merged.problems, []); // 無言の明示削除（記録しない）
});

test("RG-1618 (ii): override に無いキーは基礎から継承される", () => {
  const merged = mergeCatalog(makeBase(), {
    referenceOverrides: [{ name: "fn()", example: "fn('memo.txt')" }],
  });
  const item = merged.reference[0];
  assert.equal(item.summary, "base の要約");
  assert.equal(item.expected, "hello");
  assert.equal(item.supported, true);
  assert.deepEqual(merged.problems, []);
});

test("RG-1618 (iii): override の非null値は従来どおり上書きされる", () => {
  const merged = mergeCatalog(makeBase(), {
    referenceOverrides: [
      { name: "fn()", summary: "上書き後の要約", expected: "world" },
    ],
  });
  const item = merged.reference[0];
  assert.equal(item.summary, "上書き後の要約");
  assert.equal(item.expected, "world");
  assert.deepEqual(merged.problems, []);
});

test("RG-1618 (iv): 入力の基礎項目オブジェクトが破壊されない", () => {
  const base = makeBase();
  const snapshot = structuredClone(base);
  mergeCatalog(base, {
    referenceOverrides: [
      { name: "fn()", example: "fn('memo.txt')", expected: null },
    ],
  });
  assert.deepEqual(base, snapshot); // 入力は不変
  assert.equal(base.reference[0].expected, "hello");
});

// ---- 合成済み Python カタログ ----

const py = getDefinition("python");
clearAdvancedCache();
const adv = await loadAdvanced(py);
assert.deepEqual(
  adv.failed,
  [],
  "python の高度差分読み込みに失敗があってはならない",
);
const merged = mergeCatalog(
  { reference: py.reference, templates: py.templates, glossary: py.glossary },
  adv,
);
const byName = (name) => merged.reference.find((r) => r.name === name);

test("RG-1618 (v): open 項目の expected が無く、example と status は override どおり", () => {
  const item = byName("open");
  assert.ok(item, "open 項目が存在すること");
  assert.equal(item.expected, undefined);
  assert.ok(!("expected" in item), "expected キー自体が存在しないこと");
  assert.equal(item.example, 'open("memo.txt")');
  assert.equal(item.status, "unsupported");
});

test("RG-1618 (vi): str.format 項目の expected は保持される（正しい継承を壊さない）", () => {
  const item = byName("str.format");
  assert.ok(item, "str.format 項目が存在すること");
  assert.equal(item.expected, "2 + 3 = 5");
});

test("RG-1618 (vii): Python 合成カタログで expected を持つ項目数は 214 件", () => {
  const count = merged.reference.filter((r) => "expected" in r).length;
  assert.equal(count, 214);
});
