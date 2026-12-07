/* 収束判定ラウンド2（拡張後・第1試行）PY-ENGINE レーンの回帰テスト。
 * CLAUDE-R1 F2（分岐パス間のモジュール状態漏れ）と F15（「対応」なのに
 * 自前の例が停止する）の是正を固定する。期待値はいずれも実 CPython
 * 3.12.3（Linux）の実走と差分照合した実態。
 *
 * F2 の根本原因：パス列挙はパスごとにプログラム全体を新しい Interp で
 * 再実行するが、標準ライブラリ実装が JS モジュールスコープに持つ可変
 * 状態（calendar の defaultState、csv の方言登録表、decimal の現在
 * コンテキスト、random の全体状態、モジュール／クラス属性の上書き表
 * など）は再実行のたびに初期化されず、前に走ったパスの変更が後のパス
 * （および次の simulate 呼び出し）へ漏れていた。
 * 是正：Interp.run 開始時に stdlib-registry の resetStdlibRunState() で
 * (1) 属性上書き表と del の墓標を消去し、(2) モジュール定義・クラス
 * 定義に載るプレーンなコンテナ定数とクラス定義の parents を原状へ
 * 復元し、(3) 各実装ファイルが登録した固有状態を初期値へ戻す。
 * あわせて del mod.attr／del Class.attr に実 Python の意味論（削除後は
 * AttributeError、無い属性の del も AttributeError）を実装した。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog } from '../js/core/catalog.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function pathsOf(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  return {
    result: r,
    paths: (r.paths || []).map((p) => ({
      out: (p.outputs || []).map((o) => o.text).join('\n'),
      err: p.error ? p.error.message : null,
    })),
  };
}
const outs = async (code) => (await pathsOf(code)).paths.map((p) => p.out);

/* ============ F2：分岐内でのモジュール状態変更は他のパスへ漏れない ============ */

test('F2 calendar.setfirstweekday は通ったパスにだけ効く', async () => {
  const code = `import calendar
x = input()
if x == "a":
    calendar.setfirstweekday(6)
print(calendar.weekheader(2))`;
  assert.deepEqual(await outs(code), ['Su Mo Tu We Th Fr Sa', 'Mo Tu We Th Fr Sa Su']);
});

test('F2 冒頭（分岐前）の変更は全パスに効く（接頭辞再実行の対照）', async () => {
  const code = `import calendar
calendar.setfirstweekday(6)
x = input()
if x == "a":
    print("t")
print(calendar.weekheader(2))`;
  assert.deepEqual(await outs(code), ['t\nSu Mo Tu We Th Fr Sa', 'Su Mo Tu We Th Fr Sa']);
});

test('F2 csv.register_dialect は通ったパスにだけ残る', async () => {
  const code = `import csv
x = input()
if x == "a":
    csv.register_dialect("myd", delimiter=";")
print(csv.list_dialects())`;
  assert.deepEqual(await outs(code), ["['excel', 'excel-tab', 'unix', 'myd']", "['excel', 'excel-tab', 'unix']"]);
});

test('F2 csv.field_size_limit は通ったパスにだけ効く', async () => {
  const code = `import csv
x = input()
if x == "a":
    csv.field_size_limit(1000)
print(csv.field_size_limit())`;
  assert.deepEqual(await outs(code), ['1000', '131072']);
});

test('F2 decimal.getcontext().prec は通ったパスにだけ効く', async () => {
  const code = `import decimal
x = input()
if x == "a":
    decimal.getcontext().prec = 3
print(decimal.getcontext().prec)`;
  assert.deepEqual(await outs(code), ['3', '28']);
});

test('F2 decimal.setcontext は通ったパスにだけ効く', async () => {
  const code = `import decimal
x = input()
if x == "a":
    decimal.setcontext(decimal.Context(prec=7))
print(decimal.getcontext().prec)`;
  assert.deepEqual(await outs(code), ['7', '28']);
});

test('F2 decimal.DefaultContext への代入は漏れない', async () => {
  const code = `import decimal
x = input()
if x == "a":
    decimal.DefaultContext.prec = 5
print(decimal.DefaultContext.prec)`;
  assert.deepEqual(await outs(code), ['5', '28']);
});

test('F2 mimetypes.add_type は通ったパスにだけ効く', async () => {
  const code = `import mimetypes
x = input()
if x == "a":
    mimetypes.add_type("text/x-foo", ".foo")
print(mimetypes.guess_type("a.foo"))`;
  assert.deepEqual(await outs(code), ["('text/x-foo', None)", '(None, None)']);
});

test('F2 モジュール属性への代入一般は通ったパスにだけ効く', async () => {
  const code = `import string
x = input()
if x == "a":
    string.ascii_letters = "z"
print(string.ascii_letters)`;
  assert.deepEqual(await outs(code), ['z', 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ']);
});

test('F2 共有コンテナ定数への変更（calendar.day_name）は漏れない', async () => {
  const code = `import calendar
x = input()
if x == "a":
    calendar.day_name[0] = "XXX"
print(calendar.day_name[0])`;
  assert.deepEqual(await outs(code), ['XXX', 'Monday']);
});

test('F2 random.seed を分岐内で呼んでも他のパスは未シードのまま', async () => {
  const code = `import random
x = input()
if x == "a":
    random.seed(42)
    print(random.random())
print(random.random())`;
  const { paths } = await pathsOf(code);
  assert.equal(paths[0].out, '0.6394267984578837\n0.025010755222666936');
  assert.match(paths[1].out, /^実行時に決まる：乱数（シード未指定）/);
});

test('F2 分岐前の seed は全パスで同じ系列を再現する（対照）', async () => {
  const code = `import random
random.seed(1)
x = input()
if x == "a":
    print(random.random())
print(random.random())`;
  assert.deepEqual(await outs(code), ['0.13436424411240122\n0.8474337369372327', '0.13436424411240122']);
});

test('F2 logging の setLevel／disable／addLevelName は漏れない', async () => {
  const lvl = `import logging
x = input()
if x == "a":
    logging.getLogger("t").setLevel(logging.DEBUG)
print(logging.getLogger("t").level)`;
  assert.deepEqual(await outs(lvl), ['10', '0']);
  const dis = `import logging
x = input()
if x == "a":
    logging.disable(30)
print(logging.getLogger("t").isEnabledFor(40), logging.getLogger("t").isEnabledFor(20))`;
  // 実 CPython 3.12.3：disable(30) はレベル30以下を無効化する
  assert.deepEqual(await outs(dis), ['True False', 'True True']);
  const name = `import logging
x = input()
if x == "a":
    logging.addLevelName(15, "NOTICE")
print(logging.getLevelName(15))`;
  assert.deepEqual(await outs(name), ['NOTICE', 'Level 15']);
});

test('F2 codecs.register_error（def 定義）は通ったパスにだけ残る', async () => {
  const code = `import codecs
def myh(exc):
    return ("?", exc.end)
x = input()
if x == "a":
    codecs.register_error("myh", myh)
print(codecs.lookup_error("myh"))`;
  const { paths } = await pathsOf(code);
  assert.equal(paths[0].err, null);
  assert.match(paths[1].err, /^LookupError/);
});

test('F2 gettext.textdomain は通ったパスにだけ効く', async () => {
  const code = `import gettext
x = input()
if x == "a":
    gettext.textdomain("foo")
print(gettext.textdomain())`;
  assert.deepEqual(await outs(code), ['foo', 'messages']);
});

test('F2 contextvars：連番・現在文脈・全変数登録は一体で初期化される', async () => {
  // 連番だけ戻すと過去の実行の ContextVar とキーが衝突し、
  // Context.items() が他実行の変数を数える（G4 F-04 で検出した回帰）。
  const code = `import contextvars
v = contextvars.ContextVar('v')
ctx = contextvars.Context()
def f():
    v.set(1)
ctx.run(f)
print(len(ctx.items()))`;
  assert.deepEqual(await outs(code), ['1']);
  assert.deepEqual(await outs(code), ['1']);
});

test('F2 simulate をまたいだ状態持続もない（次の実行は初期状態）', async () => {
  await pathsOf('import calendar\ncalendar.setfirstweekday(6)');
  assert.deepEqual(await outs('import calendar\nprint(calendar.weekheader(2))'), ['Mo Tu We Th Fr Sa Su']);
  await pathsOf('import random\nrandom.seed(42)\nprint(random.random())');
  const { paths } = await pathsOf('import random\nprint(random.random())');
  assert.match(paths[0].out, /^実行時に決まる：乱数（シード未指定）/);
});

/* ============ 状態分離の対照群（従来どおり分離できているもの） ============ */

test('対照：グローバル変数・リスト・辞書・クラス属性はパス間で分離する', async () => {
  assert.deepEqual(await outs('x = input()\nv = 1\nif x == "a":\n    v = 99\nprint(v)'), ['99', '1']);
  assert.deepEqual(await outs('x = input()\nlst = [1]\nif x == "a":\n    lst.append(2)\nprint(lst)'), ['[1, 2]', '[1]']);
  assert.deepEqual(await outs('x = input()\nd = {"k": 1}\nif x == "a":\n    d["k"] = 2\nprint(d)'), ["{'k': 2}", "{'k': 1}"]);
  const cls = `class C:
    v = 1
x = input()
if x == "a":
    C.v = 99
print(C.v)`;
  assert.deepEqual(await outs(cls), ['99', '1']);
});

test('対照：VFS への作成と os.chdir はパス間で分離する', async () => {
  const vfs = `import io, os
x = input()
if x == "a":
    io.open("/tmp/newfile.txt", "w")
print(os.path.exists("/tmp/newfile.txt"))`;
  assert.deepEqual(await outs(vfs), ['True', 'False']);
  const chdir = `import os
os.mkdir("/tmp/d1")
x = input()
if x == "a":
    os.chdir("/tmp/d1")
print(os.getcwd())`;
  assert.deepEqual(await outs(chdir), ['/tmp/d1', '/']);
});

test('対照：decimal.localcontext はパスをまたいでも外へ効かない', async () => {
  // ここで固定するのは分離の性質（外側コンテキストが両パスとも不変）
  // のみ。with 内の除算に局所 prec が効かない点は土台ツリーでも同一の
  // 既存モデル化ギャップ（単一パスの意味論）で、本レーンの状態漏れ
  // ではないため期待値には土台と同一の出力を置く。報告書に観察として
  // 記録済み（実 CPython では 0.333 になる）。
  const code = `import decimal
x = input()
if x == "a":
    with decimal.localcontext() as c:
        c.prec = 3
        print(decimal.Decimal(1) / decimal.Decimal(3))
print(decimal.getcontext().prec)`;
  assert.deepEqual(await outs(code), ['0.3333333333333333333333333333\n28', '28']);
});

/* ============ del の意味論（F2 と同根の新規欠陥の是正） ============ */

test('del モジュール属性：削除したパスでは AttributeError、他パスでは残る', async () => {
  const code = `import string
x = input()
if x == "a":
    del string.digits
print(string.digits)`;
  const { paths } = await pathsOf(code);
  assert.match(paths[0].err, /^AttributeError/);
  assert.equal(paths[1].out, '0123456789');
  assert.equal(paths[1].err, null);
});

test('del 存在しないモジュール属性は AttributeError', async () => {
  const { paths } = await pathsOf('import string\ndel string.no_such_attr');
  assert.match(paths[0].err, /^AttributeError/);
});

test('del の後に再代入すると再び読める', async () => {
  const { paths } = await pathsOf('import string\ndel string.digits\nstring.digits = "01"\nprint(string.digits)');
  assert.equal(paths[0].err, null);
  assert.equal(paths[0].out, '01');
});

/* ============ 分岐パス上限とウォッチドッグ ============ */

test('上限：未知分岐が続くと truncated と理由が返る', async () => {
  const lines = [];
  for (let i = 0; i < 11; i++) lines.push(`v${i} = input()`);
  for (let i = 0; i < 11; i++) lines.push(`if v${i} == "a":\n    print(${i})`);
  const { result } = await pathsOf(lines.join('\n'));
  assert.equal(result.truncated, true);
  assert.ok(Array.isArray(result.reasons) && result.reasons.length > 0);
});

test('ウォッチドッグ：無限ループは打ち切られ、理由が返る', async () => {
  const { result } = await pathsOf('x = 0\nwhile True:\n    x += 1\n');
  assert.equal(result.truncated, true);
  assert.ok(result.reasons.some((s) => s.includes('上限')));
});

/* ============ F15：codecs の例と文面の是正 ============ */

const F15_EXPECTED = {
  'codecs.register': 'utf-8',
  'codecs.unregister': '',
  'codecs.register_error': 'True',
  'codecs.IncrementalDecoder': 'あ',
  'codecs.IncrementalDecoder.decode': ' あ',
  'codecs.decode': 'あ',
  'codecs.encode': "b'\\xe3\\x81\\x82'",
  'codecs.getdecoder': 'あ',
  'codecs.getincrementaldecoder': 'あ',
  'codecs.iterdecode': "['あ']",
  'codecs.Codec.decode': 'error',
};

test('F15 是正した codecs 項目の例は停止せず実 Python と同じ出力になる', async () => {
  const adv = await loadAdvanced(py);
  const merged = mergeCatalog(py, adv);
  const byName = new Map(merged.reference.map((r) => [r.name, r]));
  for (const [name, expected] of Object.entries(F15_EXPECTED)) {
    const item = byName.get(name);
    assert.ok(item, name + ' がカタログに存在する');
    assert.equal(item.status, 'supported', name);
    const { paths } = await pathsOf(String(item.example));
    assert.equal(paths.length, 1, name);
    assert.equal(paths[0].err, null, name + ': ' + paths[0].err);
    assert.equal(paths[0].out, expected, name);
  }
});

test('F15 codecs.encode／decode の文面は実 Python の戻り値（bytes／str）に一致する', async () => {
  const adv = await loadAdvanced(py);
  const merged = mergeCatalog(py, adv);
  const byName = new Map(merged.reference.map((r) => [r.name, r]));
  assert.equal(byName.get('codecs.encode').returns, 'bytes');
  assert.equal(byName.get('codecs.decode').returns, 'str');
  assert.ok(!byName.get('codecs.encode').description.includes('(bytes, 長さ)'));
  assert.ok(!byName.get('codecs.decode').description.includes('(str, 長さ)'));
});
