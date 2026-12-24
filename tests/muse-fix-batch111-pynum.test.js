/* バッチ111 pynum レーン回帰テスト：
 * (1) int.to_bytes の signed 範囲検査欠落（P2）：
 *     signed=True で符号付き範囲 −2^(8L−1) ≦ n ≦ 2^(8L−1)−1 を
 *     検査しておらず、範囲外が別値のバイト列へ化ける／エラーが
 *     喪失していた欠陥の是正をピン留めする。
 * (2) random.seed の bytes／bytearray 引数への虚偽 TypeError（P3）：
 *     seedStateFromValue が bytes／bytearray を処理せず、対応型と
 *     自己矛盾する TypeError に落ちていた欠陥の是正をピン留めする。
 * 期待値はすべて実 CPython 3.12.3 の実走で取得した（アプリ出力・
 * 既存テスト期待値は期待値生成に使っていない）。
 * version=1 の bytes は hash 経由ではなく latin-1 解釈の決定的
 * アルゴリズム（Lib/random.py）で再現可能であることを複数プロセス
 * 実走で確認した。bytearray の version!=2 は実 CPython が
 * TypeError: unhashable type: 'bytearray' を返す。bytes の
 * version が 1／2 以外は hash 経由でプロセスごとに変わるため、
 * str の同形と同じく未確定へ倒すことを固定する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/impl-advanced-g1.js';
import '../js/types/python/impl-advanced-g1-random.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths[0]?.outputs || []).map((o) => o.text);
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);

/* ---------- to_bytes：signed 受理形（境界内側） ---------- */
const TB_VALUES = [
  ["(127).to_bytes(1, 'big', signed=True)", "b'\\x7f'"],
  ["(127).to_bytes(1, 'little', signed=True)", "b'\\x7f'"],
  ["(-128).to_bytes(1, 'big', signed=True)", "b'\\x80'"],
  ["(-128).to_bytes(1, 'little', signed=True)", "b'\\x80'"],
  ["(-1).to_bytes(1, 'big', signed=True)", "b'\\xff'"],
  ["(32767).to_bytes(2, 'big', signed=True)", "b'\\x7f\\xff'"],
  ["(32767).to_bytes(2, 'little', signed=True)", "b'\\xff\\x7f'"],
  ["(-32768).to_bytes(2, 'big', signed=True)", "b'\\x80\\x00'"],
  ["(-32768).to_bytes(2, 'little', signed=True)", "b'\\x00\\x80'"],
  ["(2**63-1).to_bytes(8, 'big', signed=True)", "b'\\x7f\\xff\\xff\\xff\\xff\\xff\\xff\\xff'"],
  ["(2**63-1).to_bytes(8, 'little', signed=True)", "b'\\xff\\xff\\xff\\xff\\xff\\xff\\xff\\x7f'"],
  ["(-(2**63)).to_bytes(8, 'big', signed=True)", "b'\\x80\\x00\\x00\\x00\\x00\\x00\\x00\\x00'"],
  ["(-(2**63)).to_bytes(8, 'little', signed=True)", "b'\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\x80'"],
  // 長さ0：実 CPython では 0 と −1 だけが b'' になる
  ["(0).to_bytes(0, 'big', signed=True)", "b''"],
  ["(-1).to_bytes(0, 'big', signed=True)", "b''"],
  ["(-1).to_bytes(0, 'little', signed=True)", "b''"],
  ["(0).to_bytes(0, 'big')", "b''"],
  // キーワード形
  ["(127).to_bytes(length=1, byteorder='little', signed=True)", "b'\\x7f'"],
  ["(-128).to_bytes(length=1, byteorder='big', signed=True)", "b'\\x80'"],
  // 位置形の signed（保持項目：過剰受理だが結果は正しい形は変更しない）
  ["(-5).to_bytes(2, 'big', True)", "b'\\xff\\xfb'"],
  // EXACT な巨大整数（2^53 超）を受信者にする形
  ["(2**70+12345).to_bytes(10, 'big', signed=True)", "b'\\x00@\\x00\\x00\\x00\\x00\\x00\\x0009'"],
  ["(-(2**70)).to_bytes(10, 'little', signed=True)", "b'\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\xc0\\xff'"],
  ["(2**70).to_bytes(10, 'big')", "b'\\x00@\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\x00'"],
  // 符号なし形の不変
  ["(255).to_bytes(1, 'big')", "b'\\xff'"],
  ["(128).to_bytes(1, 'big')", "b'\\x80'"],
  ["(65535).to_bytes(2, 'little')", "b'\\xff\\xff'"],
  // bool 受信者
  ["True.to_bytes(1, 'big', signed=True)", "b'\\x01'"],
];
for (const [expr, exp] of TB_VALUES) {
  test('fix111-pynum to_bytes 値: ' + expr, async () => {
    const r = await run('print(' + expr + ')');
    assert.deepEqual(errs(r), [], expr);
    assert.deepEqual(outs(r), [exp], expr);
  });
}

/* ---------- to_bytes：OverflowError 形（境界外側） ---------- */
const TB_ERRORS = [
  // signed 正側（従来はエラー喪失）
  ["(128).to_bytes(1, 'big', signed=True)", '整数が長さ 1 バイトに収まりません'],
  ["(128).to_bytes(1, 'little', signed=True)", '整数が長さ 1 バイトに収まりません'],
  ["(255).to_bytes(1, 'big', signed=True)", '整数が長さ 1 バイトに収まりません'],
  ["(32768).to_bytes(2, 'big', signed=True)", '整数が長さ 2 バイトに収まりません'],
  ["(65535).to_bytes(2, 'little', signed=True)", '整数が長さ 2 バイトに収まりません'],
  ["(2**63).to_bytes(8, 'big', signed=True)", '整数が長さ 8 バイトに収まりません'],
  ["(2**64-1).to_bytes(8, 'little', signed=True)", '整数が長さ 8 バイトに収まりません'],
  // signed 負側（従来は別値のバイト列へ化けていた）
  ["(-129).to_bytes(1, 'big', signed=True)", '整数が長さ 1 バイトに収まりません'],
  ["(-129).to_bytes(1, 'little', signed=True)", '整数が長さ 1 バイトに収まりません'],
  ["(-32769).to_bytes(2, 'big', signed=True)", '整数が長さ 2 バイトに収まりません'],
  ["(-32769).to_bytes(2, 'little', signed=True)", '整数が長さ 2 バイトに収まりません'],
  ["(-(2**63)-1).to_bytes(8, 'big', signed=True)", '整数が長さ 8 バイトに収まりません'],
  ["(-(2**63)-1).to_bytes(8, 'little', signed=True)", '整数が長さ 8 バイトに収まりません'],
  // 長さ0
  ["(1).to_bytes(0, 'big', signed=True)", '整数が長さ 0 バイトに収まりません'],
  ["(-2).to_bytes(0, 'big', signed=True)", '整数が長さ 0 バイトに収まりません'],
  ["(1).to_bytes(0, 'big')", '整数が長さ 0 バイトに収まりません'],
  // キーワード形・位置形
  ["(128).to_bytes(length=1, byteorder='big', signed=True)", '整数が長さ 1 バイトに収まりません'],
  ["(-129).to_bytes(length=1, byteorder='little', signed=True)", '整数が長さ 1 バイトに収まりません'],
  ["(-129).to_bytes(1, 'big', True)", '整数が長さ 1 バイトに収まりません'],
  // 符号なし形の不変
  ["(256).to_bytes(1, 'big')", '整数が長さ 1 バイトに収まりません'],
  ["(-1).to_bytes(1, 'big')", '負の数は signed=False ではバイト列にできません'],
  ["(-1).to_bytes(0, 'big')", '負の数は signed=False ではバイト列にできません'],
];
for (const [expr, msg] of TB_ERRORS) {
  test('fix111-pynum to_bytes エラー: ' + expr, async () => {
    const r = await run('print(' + expr + ')');
    assert.equal(errs(r).length, 1, expr);
    assert.equal(errs(r)[0], 'OverflowError：' + msg, expr);
  });
}

test('fix111-pynum to_bytes: UNK 受信者は未確定のまま（誤確定・誤エラーなし）', async () => {
  const r = await run("x = int(input())\nprint(x.to_bytes(1, 'big', signed=True))");
  assert.deepEqual(errs(r), []);
  assert.ok(outs(r)[0].startsWith('実行時に決まる'), outs(r)[0]);
});

/* ---------- from_bytes：signed 解釈の全件点検（欠陥なしの固定） ---------- */
const FB_VALUES = [
  ["int.from_bytes(b'', 'big', signed=True)", '0'],
  ["int.from_bytes(b'', 'little', signed=True)", '0'],
  ["int.from_bytes(b'\\x00', 'big', signed=True)", '0'],
  ["int.from_bytes(b'\\x7f', 'big', signed=True)", '127'],
  ["int.from_bytes(b'\\x80', 'big', signed=True)", '-128'],
  ["int.from_bytes(b'\\x80', 'little', signed=True)", '-128'],
  ["int.from_bytes(b'\\xff', 'big', signed=True)", '-1'],
  ["int.from_bytes(b'\\xff\\xff', 'big', signed=True)", '-1'],
  ["int.from_bytes(b'\\x80\\x00', 'big', signed=True)", '-32768'],
  ["int.from_bytes(b'\\x80\\x00', 'little', signed=True)", '128'],
  ["int.from_bytes(b'\\x00\\x80', 'little', signed=True)", '-32768'],
  ["int.from_bytes(b'\\x80', 'big')", '128'],
  ["int.from_bytes(b'\\xff\\xff', 'big')", '65535'],
  ["int.from_bytes(bytes(range(16)), 'big', signed=True)", '5233100606242806050955395731361295'],
  ["int.from_bytes(bytes(range(16)), 'little', signed=True)", '20011376718272490338853433276725592320'],
  ["int.from_bytes(bytes=b'\\xff', byteorder='big', signed=True)", '-1'],
  ["int.from_bytes([255, 255], 'big', signed=True)", '-1'],
  ["int.from_bytes(bytearray(b'\\x80'), 'big', signed=True)", '-128'],
  // to_bytes との往復（境界値）
  ["int.from_bytes((-129 + 2**16).to_bytes(2, 'big'), 'big', signed=True)", '-129'],
];
for (const [expr, exp] of FB_VALUES) {
  test('fix111-pynum from_bytes 値: ' + expr, async () => {
    const r = await run('print(' + expr + ')');
    assert.deepEqual(errs(r), [], expr);
    assert.deepEqual(outs(r), [exp], expr);
  });
}

test('fix111-pynum from_bytes: UNK 引数は未確定のまま', async () => {
  const r = await run("b = bytes(input(), 'utf-8')\nprint(int.from_bytes(b, 'big', signed=True))");
  assert.deepEqual(errs(r), []);
  assert.ok(outs(r)[0].startsWith('実行時に決まる'), outs(r)[0]);
});

/* ---------- random.seed：bytes／bytearray（version=2） ---------- */
const SEED_V2 = [
  ["b'xy'", ['0.9186846552409125', '22', '55481', '0.6938750272781918']],
  ["bytearray(b'xy')", ['0.9186846552409125', '22', '55481', '0.6938750272781918']],
  ["b''", ['0.9602256525641875', '77', '13558', '0.3880117152955401']],
  ["bytearray(b'')", ['0.9602256525641875', '77', '13558', '0.3880117152955401']],
  ['bytes(range(256))', ['0.14149378059758566', '86', '3909', '0.17138758802555465']],
  ['bytearray(bytes(range(256)))', ['0.14149378059758566', '86', '3909', '0.17138758802555465']],
];
for (const [a, exp] of SEED_V2) {
  test('fix111-pynum seed v2: ' + a, async () => {
    const r = await run('import random\nrandom.seed(' + a + ')\nprint(random.random())\nprint(random.randint(1, 100))\nprint(random.getrandbits(16))\nprint(random.random())');
    assert.deepEqual(errs(r), [], a);
    assert.deepEqual(outs(r), exp, a);
  });
}

/* ---------- random.seed：bytes version=1（決定的アルゴリズム） ---------- */
const SEED_V1 = [
  ["b'xy'", ['0.25394264750178597', '44', '63829']],
  ["b''", ['0.8444218515250481', '98', '58343']],
  ['bytes(range(256))', ['0.40726325036111644']],
  ["b'\\xff\\x00'", ['0.5245638510646523']],
];
for (const [a, exp] of SEED_V1) {
  test('fix111-pynum seed v1: ' + a, async () => {
    const code = exp.length === 3
      ? 'import random\nrandom.seed(' + a + ', version=1)\nprint(random.random())\nprint(random.randint(1, 100))\nprint(random.getrandbits(16))'
      : 'import random\nrandom.seed(' + a + ', version=1)\nprint(random.random())';
    const r = await run(code);
    assert.deepEqual(errs(r), [], a);
    assert.deepEqual(outs(r), exp, a);
  });
}

test("fix111-pynum seed: bytearray の version=1／3 は実 CPython どおり TypeError", async () => {
  for (const ver of [1, 3]) {
    const r = await run('import random\nrandom.seed(bytearray(b\'xy\'), version=' + ver + ')\nprint(random.random())');
    assert.equal(errs(r).length, 1, 'version=' + ver);
    assert.equal(errs(r)[0], "TypeError：unhashable type: 'bytearray'", 'version=' + ver);
  }
});

test('fix111-pynum seed: bytes の version=3 は未確定（hash 経由で再現不能）', async () => {
  const r = await run("import random\nrandom.seed(b'xy', version=3)\nprint(random.random())");
  assert.deepEqual(errs(r), []);
  assert.ok(outs(r)[0].startsWith('実行時に決まる'), outs(r)[0]);
});

/* ---------- random.seed：全呼び出し経路 ---------- */
test('fix111-pynum seed: Random 構築子・インスタンス seed・キーワード形でも bytes が効く', async () => {
  const r1 = await run("import random\nr = random.Random(b'xy')\nprint(r.random())\nprint(r.randint(1, 100))");
  assert.deepEqual(errs(r1), []);
  assert.deepEqual(outs(r1), ['0.9186846552409125', '22']);
  const r2 = await run("import random\nr = random.Random()\nr.seed(bytearray(b'xy'))\nprint(r.random())");
  assert.deepEqual(errs(r2), []);
  assert.deepEqual(outs(r2), ['0.9186846552409125']);
  const r3 = await run("import random\nr = random.Random(x=b'xy')\nprint(r.random())");
  assert.deepEqual(errs(r3), []);
  assert.deepEqual(outs(r3), ['0.9186846552409125']);
  const r4 = await run("import random\nrandom.seed(a=b'xy', version=2)\nprint(random.random())");
  assert.deepEqual(errs(r4), []);
  assert.deepEqual(outs(r4), ['0.9186846552409125']);
  const r5 = await run("import random\nr = random.Random()\nr.seed(b'xy', 1)\nprint(r.random())");
  assert.deepEqual(errs(r5), []);
  assert.deepEqual(outs(r5), ['0.25394264750178597']);
});

/* ---------- random.seed：既存 seed 型の不変 ---------- */
const SEED_BASE = [
  ["'xy'", ['0.9186846552409125', '22', '55481', '0.6938750272781918']],
  ['123', ['0.052363598850944326', '12', '50394', '0.4072417636703983']],
  ['1.5', ['0.551763726942059', '33', '9532', '0.583340633280344']],
  ['42', ['0.6394267984578837', '4', '48598', '0.27502931836911926']],
];
for (const [a, exp] of SEED_BASE) {
  test('fix111-pynum seed 既存型不変: ' + a, async () => {
    const r = await run('import random\nrandom.seed(' + a + ')\nprint(random.random())\nprint(random.randint(1, 100))\nprint(random.getrandbits(16))\nprint(random.random())');
    assert.deepEqual(errs(r), [], a);
    assert.deepEqual(outs(r), exp, a);
  });
}

test('fix111-pynum seed: UNK な seed 値は誤確定しない', async () => {
  const r = await run("import random\nb = bytes(input(), 'utf-8')\nrandom.seed(b)\nprint(random.random())");
  assert.deepEqual(errs(r), []);
  assert.ok(outs(r)[0].startsWith('実行時に決まる'), outs(r)[0]);
});

test('fix111-pynum seed: 非対応型は従来どおり SEED_TYPE_ERR の TypeError', async () => {
  const r = await run('import random\nrandom.seed([1, 2])\nprint(random.random())');
  assert.equal(errs(r).length, 1);
  assert.ok(errs(r)[0].startsWith('TypeError：The only supported seed types are:'), errs(r)[0]);
});
