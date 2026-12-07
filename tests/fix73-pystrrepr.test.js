import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ73 fix73-pystrrepr レーンの回帰テスト（G06-R29-C01）。
// pyStrRepr の印字可否判定を、実行環境の Unicode 版（Node の正規表現
// カテゴリ）に依存しない版固定データ表（実 CPython 3.12.3／Unicode 15.0.0 の
// chr(cp).isprintable() 全点実測から機械生成した非印字区間表 712 区間）へ
// 置き換えたことの固定。期待値はすべて実 CPython 3.12.3 の実走で裏付けた。
// 従来の正規表現は Cn（未割り当て）を欠いていたため、Cn の文字が
// エスケープされず生文字で表示されていた（乖離 825,345 点・全件 Cn 起因）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

test("G06-R29-C01: Cn（未割り当て）の repr が CPython どおりエスケープされる", async () => {
  // BMP 内の乖離点の代表例（監査証跡 PYREF-B §2-1 の再現例を含む）
  assert.equal(await out1("print(repr(chr(0x0378)))"), "'\\u0378'");
  assert.equal(await out1("print(repr(chr(0x0379)))"), "'\\u0379'");
  assert.equal(await out1("print(repr('a' + chr(0x0378) + 'b'))"), "'a\\u0378b'");
  // Unicode 16–17 で新規割当された文字も CPython 3.12.3（Unicode 15）では Cn＝エスケープ
  assert.equal(await out1("print(repr(chr(0x1c89)))"), "'\\u1c89'");
  assert.equal(await out1("print(repr(chr(0xa7dc)))"), "'\\ua7dc'");
  assert.equal(await out1("print(repr(chr(0x10d50)))"), "'\\U00010d50'");
  // アストラル面の未割り当て域
  assert.equal(await out1("print(repr(chr(0x2ffff)))"), "'\\U0002ffff'");
  assert.equal(await out1("print(repr(chr(0x10ffff)))"), "'\\U0010ffff'");
  // 入れ子（リスト要素）・UserString の repr でも同一
  assert.equal(await out1("print([chr(0x0378), 'x'])"), "['\\u0378', 'x']");
  assert.equal(await out1("from collections import UserString\nprint(repr(UserString(chr(0x0378))))"), "'\\u0378'");
});

test("G06-R29-C01: サロゲート域・従来から一致していた非印字文字は不変", async () => {
  assert.equal(await out1("print(repr(chr(0xd800)))"), "'\\ud800'");
  assert.equal(await out1("print(repr(chr(0xdfff)))"), "'\\udfff'");
  assert.equal(await out1("print(repr(chr(0xe000)))"), "'\\ue000'"); // Co（従来一致の対照）
  assert.equal(await out1("print(repr(chr(0x00a0)))"), "'\\xa0'"); // Zs
  assert.equal(await out1("print(repr(chr(0x3000)))"), "'\\u3000'"); // Zs
  assert.equal(await out1("print(repr(chr(0xfeff)))"), "'\\ufeff'"); // Cf
  assert.equal(await out1("print(repr(chr(0xfffe)))"), "'\\ufffe'"); // Cn（非文字）
});

test("G06-R29-C01: 従来一致していた印字可能文字の表示は変わらない", async () => {
  assert.equal(await out1("print(repr('abc XYZ 123'))"), "'abc XYZ 123'");
  assert.equal(await out1("print(repr('あいうえお'))"), "'あいうえお'");
  assert.equal(await out1("print(repr(chr(0x00e9)))"), "'é'");
  assert.equal(await out1("print(repr(chr(0x20ac)))"), "'€'");
  assert.equal(await out1("print(repr(chr(0x1f600)))"), "'😀'");
  assert.equal(await out1("print(repr(chr(0x1160)))"), "'ᅠ'"); // 区間境界の内側（Lo）
  assert.equal(await out1("print(repr('a b'))"), "'a b'"); // U+0020 は印字可
});

test("G06-R29-C01: str.isprintable() も同一の版固定表で判定する", async () => {
  assert.equal(await out1("print(chr(0x0378).isprintable())"), "False");
  assert.equal(await out1("print(chr(0x1c89).isprintable())"), "False");
  assert.equal(await out1("print(chr(0xd800).isprintable())"), "False");
  assert.equal(await out1("print('abc'.isprintable(), 'a b'.isprintable(), chr(0x3042).isprintable())"), "True True True");
  assert.equal(await out1("print(chr(0x00a0).isprintable(), chr(0x1f600).isprintable())"), "False True");
});
