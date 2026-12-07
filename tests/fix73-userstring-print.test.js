import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ73 fix73-userstring-print レーンの回帰テスト（G06-R29-C01 追加検出）。
// collections.UserString.isprintable が独自の正規表現（実行環境＝Node の
// Unicode 17 カテゴリ）で判定しており、Unicode 16/17 で新規割当された文字で
// 実 CPython 3.12.3（Unicode 15.0）と乖離していた（検証レーン
// fix73-pystrrepr-verify §4 で実測確定）。素の str.isprintable と同一機構
// （エンジン側の版固定表 pyNonPrintableCp、PyAPI 経由で参照）へ一本化した
// ことの固定。期待値はすべて実 CPython 3.12.3 の実走で裏付けた。
// 乖離しうる集合（旧実装と CPython が異なる全 10,615 点）＋境界・代表点の
// 実経路照合は本レーンの証跡 probe.mjs で不一致 0 を確認済み。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const US = "from collections import UserString\n";

test("G06-R29-C01追加検出: Unicode 16/17 新規割当文字の UserString.isprintable が CPython と一致", async () => {
  // 検証レーン §4 の実測乖離点（是正前は UserString=True、CPython=False）
  assert.equal(await out1(US + "print(UserString(chr(0x1c89)).isprintable())"), "False");
  assert.equal(await out1(US + "print(UserString(chr(0xa7dc)).isprintable())"), "False");
  assert.equal(await out1(US + "print(UserString(chr(0x10d50)).isprintable())"), "False");
  // 素の str.isprintable（是正済み主機構）と同一結果になる
  assert.equal(await out1(US + "print(UserString(chr(0x1c89)).isprintable() == chr(0x1c89).isprintable())"), "True");
  assert.equal(await out1(US + "print(UserString(chr(0x10d50)).isprintable() == chr(0x10d50).isprintable())"), "True");
});

test("G06-R29-C01追加検出: Cn・非印字の代表点と従来一致点は不変", async () => {
  assert.equal(await out1(US + "print(UserString(chr(0x0378)).isprintable())"), "False"); // Cn（両版共通）
  assert.equal(await out1(US + "print(UserString(chr(0xe000)).isprintable())"), "False"); // Co
  assert.equal(await out1(US + "print(UserString(chr(0xd800)).isprintable())"), "False"); // Cs（サロゲート）
  assert.equal(await out1(US + "print(UserString(chr(0x00a0)).isprintable())"), "False"); // Zs
  assert.equal(await out1(US + "print(UserString(chr(0x3000)).isprintable())"), "False"); // Zs
  assert.equal(await out1(US + "print(UserString(chr(0xfeff)).isprintable())"), "False"); // Cf
  assert.equal(await out1(US + "print(UserString('あ').isprintable())"), "True");
  assert.equal(await out1(US + "print(UserString('abc XYZ 123').isprintable())"), "True");
  assert.equal(await out1(US + "print(UserString(chr(0x1f600)).isprintable())"), "True");
});

test("G06-R29-C01追加検出: 文字列としての意味論（空・空白・混在）が CPython と一致", async () => {
  assert.equal(await out1(US + "print(UserString('').isprintable())"), "True"); // CPython: 空文字列は True
  assert.equal(await out1(US + "print(UserString(' ').isprintable())"), "True"); // U+0020 は印字可
  assert.equal(await out1(US + "print(UserString('a b').isprintable())"), "True");
  assert.equal(await out1(US + "print(UserString('a\\tb').isprintable())"), "False");
  assert.equal(await out1(US + "print(UserString('a' + chr(0x0378) + 'b').isprintable())"), "False");
  assert.equal(await out1(US + "print(UserString('x' + chr(0x1c89)).isprintable())"), "False");
});
