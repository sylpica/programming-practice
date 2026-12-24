/* 修正バッチ121 float121 レーン回帰テスト（RG-1577）：
 * 巨大 int の float() 変換オーバーフロー。実 CPython 3.12.3 は
 * OverflowError: int too large to convert to float で停止する範囲でも、
 * アプリは EXACT 整数の v（Number(BigInt)＝±Infinity）を無検査で
 * float 化し inf／-inf の確定値を提示していた（例外の喪失＋誤値）。
 * 是正は engine.js の intFloatOvfs121（丸め閾値 2^1024−2^970 を超える
 * int のみ送出）で、float() 本体・__float__／__index__ 戻り値・
 * float.from_number・complex() 引数・複素数混合演算・正確整数の
 * float 混合算術・整数同士の真除算・負指数冪・float 系書式へ接続した。
 * 期待値はすべて実 CPython 3.12.3 の新規実走で取得した（アプリ出力・
 * 既存テスト期待値は期待値生成に使っていない）。例外として
 * float.from_number は実 CPython 3.12.3 に存在しない（アプリが
 * docs 3.14 委譲で実装した独自表面）ため、float() との変換一貫性だけを
 * 固定する（オラクル実測の対象外であることを明記する）。
 * 境界の要点：DBL_MAX ちょうど（2^1024−2^971）だけでなく、DBL_MAX を
 * 超えても丸めて DBL_MAX になる値（2^1024−2^970−1 等）は変換でき、
 * 丸め閾値ちょうど（2^1024−2^970）から OverflowError になる。
 * float 演算自体のオーバーフロー（1e308*10→inf、文字列経由の
 * float('1e400')→inf、float リテラル 1e400→inf）はオラクル一致の
 * 別形であり不変であることをあわせて固定する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths[0]?.outputs || []).map((o) => o.text);
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);
const OVF = 'OverflowError：整数が大きすぎて小数（float）に変換できません';
const OVF_DIV = 'OverflowError：割り算の結果が大きすぎて小数（float）で表せません';

/* ---------- float()：OverflowError 形（境界外側 × 変換経路） ---------- */
const FLOAT_OVF = [
  'print(float(10**400))', // リテラル式（確定形）
  'print(float(10**309))', // 確定形
  'print(float(2**1024))', // 確定形
  'print(float(2**1024 - 1))',
  'print(float(2**1024 - 2**970))', // 丸め閾値ちょうど
  'print(float(-(10**400)))', // 負数側（確定形）
  'print(float(-(2**1024)))',
  'print(float(-(2**1024 - 2**970)))',
  'x = 10**400\nprint(float(x))', // 変数経路（確定形）
  'x = -(10**400)\nprint(float(x))',
  'print(float(10**400 + 0))', // 式経路
  'print(float((10**400)//2))',
  'print(float(10**308 + 10**308))',
  "print(float(int('1' + '0'*400)))", // int(文字列) 経路
  'print(float(10**400).__class__)',
];
for (const code of FLOAT_OVF) {
  test('fix121 float() OverflowError: ' + code.replace(/\n/g, ' / '), async () => {
    const r = await run(code);
    assert.deepEqual(outs(r), [], code);
    assert.deepEqual(errs(r), [OVF], code);
  });
}

/* ---------- float()：境界内側の値（不変） ---------- */
const FLOAT_VALUES = [
  ['print(float(10**308))', '1e+308'],
  ['print(float(2**1023))', '8.98846567431158e+307'],
  ['print(float(17976931348623157 * 10**292))', '1.7976931348623157e+308'], // DBL_MAX ちょうど
  ['print(float(17976931348623158 * 10**292))', '1.7976931348623157e+308'], // DBL_MAX 超だが丸めて DBL_MAX
  ['print(float((17976931348623157 * 10**292) + 1))', '1.7976931348623157e+308'],
  ['print(float((17976931348623157 * 10**292) - 1))', '1.7976931348623157e+308'],
  ['print(float(2**1024 - 2**971))', '1.7976931348623157e+308'], // DBL_MAX ちょうど（2進）
  ['print(float(2**1024 - 2**970 - 1))', '1.7976931348623157e+308'], // 丸め閾値の内側
  ['print(float(-(17976931348623157 * 10**292)))', '-1.7976931348623157e+308'],
  ['print(float(-(2**1024 - 2**970 - 1)))', '-1.7976931348623157e+308'],
  ['print(float(0))', '0.0'],
  ['print(float(-5))', '-5.0'],
  ['print(float(True))', '1.0'],
  ['print(float(1e308))', '1e+308'],
  ['print(abs(float(10**308)))', '1e+308'],
  ['print(-float(10**308))', '-1e+308'],
];
for (const [code, exp] of FLOAT_VALUES) {
  test('fix121 float() 値: ' + code, async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    assert.deepEqual(outs(r), [exp], code);
  });
}

/* ---------- float 演算・文字列・リテラルの inf は正当（不変） ---------- */
const INF_OK = [
  ['print(1e308 * 10)', 'inf'], // float 演算のオーバーフロー
  ['print(float(2**1023) * 2)', 'inf'],
  ["print(float('1e400'))", 'inf'], // 文字列経由は変換エラーにならない
  ["print(float('inf'))", 'inf'],
  ['print(1e400)', 'inf'], // float リテラル
  ['print(float(10**400) if False else 1)', '1'], // 評価されない分岐は不発
];
for (const [code, exp] of INF_OK) {
  test('fix121 inf 正当形: ' + code, async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    assert.deepEqual(outs(r), [exp], code);
  });
}

/* ---------- try-except 形 ---------- */
test('fix121 try-except: OverflowError を捕捉できる（確定形）', async () => {
  const r = await run("try:\n    print(float(10**400))\nexcept OverflowError:\n    print('OverflowError')");
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['OverflowError']);
});
test('fix121 try-except: 負数側も捕捉できる', async () => {
  const r = await run("try:\n    print(float(-(10**400)))\nexcept OverflowError:\n    print('OverflowError')");
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['OverflowError']);
});
test('fix121 except as e: str(e) は CPython 文言', async () => {
  const r = await run("try:\n    print(float(10**400))\nexcept OverflowError as e:\n    print(e)");
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['int too large to convert to float']);
});
test('fix121 try-except: float 混合演算の OverflowError も捕捉できる', async () => {
  const r = await run("try:\n    x = (10**400) + 0.0\n    print('no')\nexcept OverflowError:\n    print('OverflowError')");
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['OverflowError']);
});
test('fix121 except as e: 真除算の str(e) は専用文言', async () => {
  const r = await run("try:\n    x = (10**400) / 1\n    print('no')\nexcept OverflowError as e:\n    print(e)");
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['integer division result too large for a float']);
});

/* ---------- 暗黙変換（float 混合算術・冪・complex・書式） ---------- */
const IMPLICIT_OVF = [
  'print((10**400) + 0.0)',
  'print((10**400) - 0.0)',
  'print((10**400) * 1.0)',
  'print((10**400) * 0.0)', // 0 倍でも変換が先に起きる
  'print(0.0 * (10**400))',
  'print((-(10**400)) * 1.0)',
  'print((10**400) / 1.0)',
  'print((10**400) // 1.0)',
  'print((10**400) % 1.0)',
  'print(divmod(10**400, 1.0))',
  'print((10**400) ** -1)',
  'print((10**400) ** -2)',
  'print((10**400) ** 0.5)',
  'print(pow(10**400, 1.0))',
  'print(pow(2**1024, -1))',
  'print(float(10**400) * 0)', // float() 自体が先に送出する
  'print(complex(10**400, 0))',
  'print(complex(10**400))',
  'print((10**400) + 1j)',
  'print(1j * (10**400))',
  "print(format(10**400, '.1f'))",
  "print(format(10**400, '.1e'))",
  "print(format(10**400, '.6g'))",
  "print(f'{2**1024:.2e}')",
];
for (const code of IMPLICIT_OVF) {
  test('fix121 暗黙変換 OverflowError: ' + code, async () => {
    const r = await run(code);
    assert.deepEqual(outs(r), [], code);
    assert.deepEqual(errs(r), [OVF], code);
  });
}
test('fix121 真除算 OverflowError（専用文言）: (10**400) / 1', async () => {
  const r = await run('print((10**400) / 1)');
  assert.deepEqual(outs(r), []);
  assert.deepEqual(errs(r), [OVF_DIV]);
});

/* ---------- 真除算の有限値（BigInt 商で正しく丸める） ---------- */
const DIV_VALUES = [
  ['print((10**400) / (10**400))', '1.0'],
  ['print((-(10**400)) / (10**400))', '-1.0'],
  ['print((10**400) / (10**398))', '100.0'],
  ['print((10**308) / (10**400))', '1e-92'],
  ['print(1 / (10**400))', '0.0'],
  ['print((2**2000) / (2**1000))', '1.0715086071862673e+301'],
  ['print(pow(10**308, 1.0))', '1e+308'],
  ['print((2**1023) ** -1)', '1.1125369292536007e-308'],
];
for (const [code, exp] of DIV_VALUES) {
  test('fix121 真除算・冪の値: ' + code, async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    assert.deepEqual(outs(r), [exp], code);
  });
}

/* ---------- 整数演算・比較・文字列化は不変 ---------- */
const INT_OK = [
  ['print((10**400) % (10**400))', '0'],
  ['print((10**400) // (10**400))', '1'],
  ['print(divmod(10**400, 10**400))', '(1, 0)'],
  ['print((10**400) ** 0)', '1'],
  ['print((10**400) > 1e308)', 'True'],
  ['print((10**400) < 1e308)', 'False'],
  ["print((10**400) == float('inf'))", 'False'],
  ["print((10**400) > float('inf'))", 'False'],
  ['print(10**400 == 10**400)', 'True'],
  ["print(format(10**400, 'd'))", '1' + '0'.repeat(400)],
  ["print(format(17976931348623157 * 10**292, '.1f'))", '179769313486231570814527423731704356798070567525844996598917476803157260780028538760589558632766878171540458953514382464234321326889464182768467546703537516986049910576551282076245490090389328944075868508455133942304583236903222948165808559332123348274797826204144723168738177180919299881250404026184124858368.0'],
  ["print(f'{2**1023:.2e}')", '8.99e+307'],
];
for (const [code, exp] of INT_OK) {
  test('fix121 整数表面の不変: ' + code, async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    assert.deepEqual(outs(r), [exp], code);
  });
}

/* ---------- サブクラス／__index__ 経路 ---------- */
test('fix121 int サブクラス経由の float() も OverflowError', async () => {
  const r = await run('class A(int):\n    pass\nprint(float(A(10**400)))');
  assert.deepEqual(outs(r), []);
  assert.deepEqual(errs(r), [OVF]);
});
test('fix121 int サブクラスの通常値は不変', async () => {
  const r = await run('class A(int):\n    pass\nprint(float(A(5)))');
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['5.0']);
});
test('fix121 __index__ 戻り値経由の float() も OverflowError', async () => {
  const r = await run('class C:\n    def __index__(self):\n        return 10**400\nprint(float(C()))');
  assert.deepEqual(outs(r), []);
  assert.deepEqual(errs(r), [OVF]);
});
test('fix121 __index__ の通常値は不変', async () => {
  const r = await run('class C:\n    def __index__(self):\n        return 5\nprint(float(C()))');
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['5.0']);
});
test('fix121 __float__ の通常値は不変', async () => {
  const r = await run('class B:\n    def __float__(self):\n        return 1.5\nprint(float(B()))');
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['1.5']);
});

/* ---------- float.from_number（アプリ独自表面：float() との一貫性） ---------- */
test('fix121 float.from_number の OverflowError（float() と一貫）', async () => {
  const r = await run('print(float.from_number(10**400))');
  assert.deepEqual(outs(r), []);
  assert.deepEqual(errs(r), [OVF]);
});
test('fix121 float.from_number の通常値は不変', async () => {
  const r = await run('print(float.from_number(10**308))');
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['1e+308']);
});

/* ---------- int() 恒等変換（同根の虚偽 OverflowError 是正） ---------- */
const INT_IDENTITY = [
  ['print(int(10**400) == 10**400)', 'True'], // 従来は float 無限大と誤認し虚偽 OverflowError
  ['x = 10**400\nprint(int(x) == x)', 'True'],
  ['class A(int):\n    pass\nprint(A(10**400) == 10**400)', 'True'],
  ['class A(int):\n    pass\nprint(int(A(10**400)) == 10**400)', 'True'],
  ["print(int(float('inf')))", null], // float 無限大の int() は従来どおり OverflowError（下で個別に確認）
];
for (const [code, exp] of INT_IDENTITY.slice(0, 4)) {
  test('fix121 int() 恒等: ' + code.replace(/\n/g, ' / '), async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    assert.deepEqual(outs(r), [exp], code);
  });
}
test("fix121 int(float('inf')) は従来どおり OverflowError（不変）", async () => {
  const r = await run("print(int(float('inf')))");
  assert.deepEqual(outs(r), []);
  assert.deepEqual(errs(r), ['OverflowError：無限大や NaN は整数に変換できません']);
});
test("fix121 int(float('nan')) は従来どおり ValueError（不変）", async () => {
  const r = await run("print(int(float('nan')))");
  assert.deepEqual(outs(r), []);
  assert.deepEqual(errs(r), ['ValueError：無限大や NaN は整数に変換できません']);
});

/* ---------- 未確定値は誤エラーにしない ---------- */
test('fix121 float(未確定の入力値) は未確定のまま（誤エラーなし）', async () => {
  const r = await run('x = int(input())\nprint(float(x))');
  assert.deepEqual(errs(r), []);
  assert.ok(outs(r)[0].startsWith('実行時に決まる'), outs(r)[0]);
});

/* ---------- バッチ123（RG-1583／M121-2）：bigDivToFloat121 の偶数丸め tie 形 ----------
 * 商がちょうど x.5 ulp（隣り合う double の中点）になる巨大整数同士の
 * 真除算。変異 M121-2（tie の場合の増分除去）は Q（切り詰めた仮数）が
 * 奇数の tie でのみ正本と乖離する（偶数丸めで切り上がるべき形）。
 * 期待値は全件、実 CPython 3.12.3 の新規実走（巨大整数同士の真除算）で
 * 取得し、アプリ正本の実測とも全件一致を確認した（証跡は統括側
 * fix123/m1212-* を参照）。コード形は (p * C) / (q * C)（C は巨大な
 * 共通因子）で p/q が目標の商に等しく、被除数・除数がともに double へ
 * 丸め溢れするため bigDivToFloat121 経路を通る。Q 偶数の tie と
 * 非 tie 隣接形は対照（変異下でも等価）として正しい値を固定し、
 * subnormal 域の tie は最終段の double 乗算で丸めが決まる形として
 * 正しい値を固定する（この変異では等価であることを実測済み）。 */
const TIE_DIV = [
  // tie-e52-Qodd-max
  ["tie-e52-Qodd-max", "print(((18014398509481983 * (10**400))) / ((2 * (10**400))))", "9007199254740992.0"],
  // tie-e52-Qeven-ctrl
  ["tie-e52-Qeven-ctrl", "print(((18014398509481981 * (10**400))) / ((2 * (10**400))))", "9007199254740990.0"],
  // tie-e52-Qodd-min
  ["tie-e52-Qodd-min", "print(((9007199254740995 * (10**400))) / ((2 * (10**400))))", "4503599627370498.0"],
  // tie-e52-Qeven-min-ctrl
  ["tie-e52-Qeven-min-ctrl", "print(((9007199254740993 * (10**400))) / ((2 * (10**400))))", "4503599627370496.0"],
  // tie-e51-Qodd
  ["tie-e51-Qodd", "print(((9007199254740995 * (10**400))) / ((4 * (10**400))))", "2251799813685249.0"],
  // tie-e51-Qeven-ctrl
  ["tie-e51-Qeven-ctrl", "print(((13510798882111493 * (10**400))) / ((4 * (10**400))))", "3377699720527873.0"],
  // tie-e0-Qodd
  ["tie-e0-Qodd", "print(((9007199254740995 * (10**400))) / ((9007199254740992 * (10**400))))", "1.0000000000000004"],
  // tie-e0-Qeven-ctrl
  ["tie-e0-Qeven-ctrl", "print(((9007199254740993 * (10**400))) / ((9007199254740992 * (10**400))))", "1.0"],
  // tie-e0-Qodd-top
  ["tie-e0-Qodd-top", "print(((18014398509481983 * (10**400))) / ((9007199254740992 * (10**400))))", "2.0"],
  // tie-e100-Qodd
  ["tie-e100-Qodd", "print(((1267650600228229823709168271360 * (10**400))) / ((1 * (10**400))))", "1.26765060022823e+30"],
  // tie-e100-Qeven-ctrl
  ["tie-e100-Qeven-ctrl", "print(((1267650600228230105184144982016 * (10**400))) / ((1 * (10**400))))", "1.26765060022823e+30"],
  // tie-e200-Qodd
  ["tie-e200-Qodd", "print(((2410407066388487375778520609206580358926512483730001779228672 * (10**400))) / ((1 * (10**400))))", "2.4104070663884876e+60"],
  // tie-em10-Qodd
  ["tie-em10-Qodd", "print(((9007199254740995 * (10**400))) / ((9223372036854775808 * (10**400))))", "0.0009765625000000004"],
  // tie-em60-Qodd
  ["tie-em60-Qodd", "print(((18014398509481983 * (10**400))) / ((10384593717069655257060992658440192 * (10**400))))", "1.734723475976807e-18"],
  // tie-em60-Qeven-ctrl
  ["tie-em60-Qeven-ctrl", "print(((18014398509481981 * (10**400))) / ((10384593717069655257060992658440192 * (10**400))))", "1.7347234759768067e-18"],
  // tie-neg-num
  ["tie-neg-num", "print(((-(18014398509481983) * (10**400))) / ((2 * (10**400))))", "-9007199254740992.0"],
  // tie-neg-den
  ["tie-neg-den", "print(((18014398509481983 * (10**400))) / ((-(2) * (10**400))))", "-9007199254740992.0"],
  // tie-neg-both
  ["tie-neg-both", "print(((-(18014398509481983) * (10**400))) / ((-(2) * (10**400))))", "9007199254740992.0"],
  // tie-e0-neg-num
  ["tie-e0-neg-num", "print(((-(9007199254740995) * (10**400))) / ((9007199254740992 * (10**400))))", "-1.0000000000000004"],
  // tie-e100-neg-den
  ["tie-e100-neg-den", "print(((1267650600228229823709168271360 * (10**400))) / ((-(1) * (10**400))))", "-1.26765060022823e+30"],
  // tie-scale-2pow
  ["tie-scale-2pow", "print(((18014398509481983 * (2**1400))) / ((2 * (2**1400))))", "9007199254740992.0"],
  // tie-scale-3e399
  ["tie-scale-3e399", "print(((18014398509481983 * (3*10**399))) / ((2 * (3*10**399))))", "9007199254740992.0"],
  // tie-scale-10pow800
  ["tie-scale-10pow800", "print(((9007199254740995 * (10**800))) / ((4 * (10**800))))", "2251799813685249.0"],
  // tie-scale-2pow-Qeven-ctrl
  ["tie-scale-2pow-Qeven-ctrl", "print(((18014398509481981 * (2**1400))) / ((2 * (2**1400))))", "9007199254740990.0"],
  // tie-e1023-Qeven-ctrl
  ["tie-e1023-Qeven-ctrl", "print(((179769313486231560835325876058105298516207002341652166261661174625869553267292326574530099287946549246750631490335877017522087105926987962906277604735569213290190919152394180476217125334960946356387261286640198029037799514183602981511756283727771403830521483963923935633133642802139091669457927874464075218944 * (10**400))) / ((1 * (10**400))))", "1.7976931348623155e+308"],
  // nontie-above
  ["nontie-above", "print((36028797018963967 * (10**400)) / (4 * (10**400)))", "9007199254740992.0"],
  // nontie-below
  ["nontie-below", "print((36028797018963965 * (10**400)) / (4 * (10**400)))", "9007199254740991.0"],
  // probe-literal
  ["probe-literal", "print((90071992547409915000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000) / (10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000))", "9007199254740992.0"],
  // subnormal-tie-1
  ["subnormal-tie-1", "print((1 * (10**400)) / (404804506614621236704990693437834614099113299528284236713802716054860679135990693783920767402874248990374155728633623822779617474771586953734026799881477019843034848553132722728933815484186432682479535356945490137124014966849385397236206711298319112681620113024717539104666829230461005064372655017292012526615415482186989568 * (10**400)))", "0.0"],
  // subnormal-tie-3
  ["subnormal-tie-3", "print((3 * (10**400)) / (404804506614621236704990693437834614099113299528284236713802716054860679135990693783920767402874248990374155728633623822779617474771586953734026799881477019843034848553132722728933815484186432682479535356945490137124014966849385397236206711298319112681620113024717539104666829230461005064372655017292012526615415482186989568 * (10**400)))", "1e-323"],
  // subnormal-tie-5
  ["subnormal-tie-5", "print((5 * (10**400)) / (404804506614621236704990693437834614099113299528284236713802716054860679135990693783920767402874248990374155728633623822779617474771586953734026799881477019843034848553132722728933815484186432682479535356945490137124014966849385397236206711298319112681620113024717539104666829230461005064372655017292012526615415482186989568 * (10**400)))", "1e-323"],
];
for (const [label, code, exp] of TIE_DIV) {
  test('fix123 M121-2 tie 真除算の値: ' + label, async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    assert.deepEqual(outs(r), [exp], code);
  });
}
// tie-e1023-Qodd-overflow：丸め閾値ちょうどの tie。偶数丸めで 2**1024 側へ切り上がるため
// 実 CPython は OverflowError（integer division result too large for a float）。
// 変異下では DBL_MAX の有限値が提示されてしまう形。
test('fix123 M121-2 tie 真除算 OverflowError: tie-e1023-Qodd-overflow', async () => {
  const r = await run("print(((179769313486231580793728971405303415079934132710037826936173778980444968292764750946649017977587207096330286416692887910946555547851940402630657488671505820681908902000708383676273854845817711531764475730270069855571366959622842914819860834936475292719074168444365510704342711559699508093042880177904174497792 * (10**400))) / ((1 * (10**400))))");
  assert.deepEqual(outs(r), []);
  assert.deepEqual(errs(r), [OVF_DIV]);
});
