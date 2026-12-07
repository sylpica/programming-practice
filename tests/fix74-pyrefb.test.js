import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ74 fix74-pyrefb レーンの回帰テスト（PYREF-B-R31-01、P2）。
// UserString の isdigit／isnumeric／isspace が独自の正規表現・ハードコード
// 集合で判定しており、素の str とも実 CPython 3.12.3（Unicode 15.0.0）とも
// 食い違っていた（isnumeric の漢数字追加集合81点の欠落、isdigit の
// 取りこぼし116点＋誤包含11点、isspace の欠落5点＋誤包含1点）。あわせて
// 素の str.isnumeric の手書きリスト（PY_NUMERIC_EXTRA「常用」漢数字）が
// 49点を欠いていた。是正はバッチ73の版固定表の作法に倣い、実 CPython
// 3.12.3 の全コードポイント実測から機械生成した版固定区間表
// （decimal 64区間／digit 83区間／numeric 209区間／space 10区間）＋
// 二分探索へ isdecimal／isdigit／isnumeric／isspace を一般形で揃え、
// UserString 側はエンジン側ヘルパ（PyAPI.pyDecimalCp 等）へ一本化した。
// 期待値はすべて実 CPython 3.12.3 の実走で裏付けた。全コードポイント
// （1,114,112点）走査は検証スクリプト側で実施し、機構レベル（版固定表の
// 逐語抽出）・実経路の境界±1＋ランダム 2,337 点・実経路の 8,192 点
// チャンク件数照合のいずれも不一致 0 を確認済み。本テストは境界・代表点
// で固定する。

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

test("PYREF-B-R31-01: str.isnumeric の漢数字49点（手書きリスト欠落分）が True になる", async () => {
  assert.equal(await out1("print('壹'.isnumeric())"), "True"); // U+58F9
  assert.equal(await out1("print('陸'.isnumeric())"), "True"); // U+9646
  assert.equal(await out1("print(chr(0x3405).isnumeric())"), "True"); // 㐅
  assert.equal(await out1("print(chr(0x9621).isnumeric())"), "True"); // 阡
  assert.equal(await out1("print(chr(0x20001).isnumeric())"), "True"); // 𠀁（アストラル面）
  assert.equal(await out1("print(chr(0xf96b).isnumeric())"), "True"); // 參（互換漢字）
  // 従来から True だった常用漢数字・数値文字は不変
  assert.equal(await out1("print('一二三四五六七八九十百千万億兆'.isnumeric())"), "True");
  assert.equal(await out1("print('½'.isnumeric(), '⅓'.isnumeric(), '²'.isnumeric())"), "True True True");
  assert.equal(await out1("print('a'.isnumeric(), ''.isnumeric())"), "False False");
});

test("PYREF-B-R31-01: UserString.isnumeric が素の str と一致する（漢数字追加集合81点）", async () => {
  assert.equal(await out1(US + "print(UserString('一').isnumeric())"), "True"); // 是正前はアプリ False（非対称）
  assert.equal(await out1(US + "print(UserString('壹').isnumeric())"), "True");
  assert.equal(await out1(US + "print(UserString('陸').isnumeric())"), "True");
  assert.equal(await out1(US + "print(UserString('一二三').isnumeric())"), "True");
  assert.equal(await out1(US + "print(UserString(chr(0x3405)).isnumeric() == chr(0x3405).isnumeric())"), "True");
  assert.equal(await out1(US + "print(UserString('a').isnumeric(), UserString('').isnumeric())"), "False False");
});

test("PYREF-B-R31-01: UserString.isdigit の取りこぼし116点が True になる", async () => {
  assert.equal(await out1(US + "print(UserString(chr(0x1369)).isdigit())"), "True"); // ፩ エチオピア数字
  assert.equal(await out1(US + "print(UserString(chr(0x1371)).isdigit())"), "True");
  assert.equal(await out1(US + "print(UserString(chr(0x19da)).isdigit())"), "True"); // ᧚
  assert.equal(await out1(US + "print(UserString(chr(0x2070)).isdigit())"), "True"); // ⁰ 上付き
  assert.equal(await out1(US + "print(UserString(chr(0x2080)).isdigit())"), "True"); // ₀ 下付き
  assert.equal(await out1(US + "print(UserString(chr(0x2474)).isdigit())"), "True"); // ⑴ 括弧付き
  assert.equal(await out1(US + "print(UserString('²³¹').isdigit(), UserString('1²').isdigit())"), "True True");
});

test("PYREF-B-R31-01: UserString.isdigit の誤包含11点（⑩–⑳）が False になる", async () => {
  assert.equal(await out1(US + "print(UserString(chr(0x2469)).isdigit())"), "False"); // ⑩ 是正前はアプリ True
  assert.equal(await out1(US + "print(UserString(chr(0x2473)).isdigit())"), "False"); // ⑳
  assert.equal(await out1(US + "print(UserString(chr(0x2469)).isnumeric())"), "True"); // numeric では True（実物どおり）
  assert.equal(await out1(US + "print(UserString(chr(0x2460)).isdigit())"), "True"); // ① は digit True
  assert.equal(await out1("print('½'.isdigit(), chr(0x2469).isdigit())"), "False False"); // 素の str 側も同値
});

test("PYREF-B-R31-01: UserString.isspace の欠落5点・誤包含1点が是正される", async () => {
  assert.equal(await out1(US + "print(UserString(chr(0x1c)).isspace())"), "True"); // 是正前はアプリ False
  assert.equal(await out1(US + "print(UserString(chr(0x1f)).isspace())"), "True");
  assert.equal(await out1(US + "print(UserString(chr(0x85)).isspace())"), "True"); // NEL
  assert.equal(await out1(US + "print(UserString(chr(0xfeff)).isspace())"), "False"); // 是正前はアプリ True（JS \s の混入）
  assert.equal(await out1(US + "print(UserString(' \\t\\n').isspace(), UserString(chr(0xa0)).isspace())"), "True True");
  assert.equal(await out1(US + "print(UserString(chr(0x200b)).isspace(), UserString('').isspace())"), "False False");
  // 素の str 側は従来どおり同値（非対称の解消）
  assert.equal(await out1("print(chr(0x1c).isspace(), chr(0xfeff).isspace())"), "True False");
});

test("PYREF-B-R31-01: 版固定化で Unicode 16/17 の新規 Nd が str／UserString とも CPython 3.12.3 に揃う", async () => {
  // U+10D40 は Unicode 16 で Nd に新規割当（CPython 3.12.3／Unicode 15 では未割当）
  assert.equal(await out1("print(chr(0x10d40).isdigit(), chr(0x10d40).isdecimal(), chr(0x10d40).isnumeric())"), "False False False");
  assert.equal(await out1(US + "print(UserString(chr(0x10d40)).isdigit(), UserString(chr(0x10d40)).isdecimal())"), "False False");
  // Unicode 15 で実在する Nd は不変
  assert.equal(await out1("print(chr(0x10d30).isdecimal(), chr(0x1fbf0).isdecimal())"), "True True");
  assert.equal(await out1(US + "print(UserString(chr(0x10d30)).isdecimal())"), "True");
  assert.equal(await out1("print('٣'.isdecimal(), '²'.isdecimal(), '٣'.isdigit())"), "True False True");
});

test("PYREF-B-R31-01: 区間境界±1 の代表点が str／UserString で一致する", async () => {
  // numeric 区間の境界（U+3405 は区間始点、U+3404 は対象外）
  assert.equal(await out1("print(chr(0x3404).isnumeric(), chr(0x3405).isnumeric())"), "False True");
  assert.equal(await out1(US + "print(UserString(chr(0x3404)).isnumeric(), UserString(chr(0x3405)).isnumeric())"), "False True");
  // digit 区間の境界（U+1369–1371 の外側）
  assert.equal(await out1("print(chr(0x1368).isdigit(), chr(0x1369).isdigit(), chr(0x1372).isdigit())"), "False True False");
  // space は29点のみ：U+200A まで True、U+200B は False
  assert.equal(await out1("print(chr(0x200a).isspace(), chr(0x200b).isspace())"), "True False");
  // サロゲート域は全述語 False（実物どおり）
  assert.equal(await out1("print(chr(0xd800).isdigit(), chr(0xd800).isnumeric(), chr(0xd800).isspace())"), "False False False");
});
