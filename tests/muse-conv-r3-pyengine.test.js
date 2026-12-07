/* 収束判定ラウンド（第2試行）PY-ENGINE レーンの回帰テスト。
 * 第1試行で是正した F2 リセット基盤の保持確認（新しい形状での再実測）と、
 * リセット登録の網羅性掃引・del の兄弟面・引き継ぎ裁定2件で見つけた
 * 新規欠陥の是正を固定する。期待値はいずれも実 CPython 3.12.3（Linux）の
 * 実走と差分照合した実態。
 *
 * 新規欠陥1（F2 と同根）：bdb のブレークポイント登録表（bpState）が
 * リセット対象外で、番号カウンタだけが初期化されていた。前の実行・別パスで
 * 作られたブレークポイントが bpbynumber／get_all_breaks に残り続けていた。
 * 新規欠陥2（PY-REF 申し送りの裁定）：getattr／hasattr／setattr／delattr の
 * 組み込み関数が標準ライブラリの値（クラス値・インスタンス・モジュール）を
 * 見ておらず、ドット参照できる属性が「無い」になっていた（pyGetAttr に
 * 対象形状の分岐が無く、組み込み関数側もモジュール値を未確定値として
 * 素通りさせていた）。ドット参照と同じ解決順を再現して是正。
 * 新規欠陥3：sched のイベント連番がモジュール共有で、CPython（スケジューラ
 * ごとのカウンタ）と食い違っていた。インスタンス側のカウンタへ是正。
 * 裁定（模型限界＋無言の解消）：decimal.localcontext の with 形は、エンジンが
 * ネイティブ値の __enter__／__exit__ を呼ばない模型の制約で効かない（手動の
 * __enter__／__exit__ 呼び出しは実物どおり動作することを対照で確認）。
 * 従来は無言で外側のコンテキストのまま計算していたため、with 文で
 * ネイティブなコンテキストマネージャを使う場合に、その旨の注意を出す。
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
      trace: (p.trace || []).map((t) => t.text).join('\n'),
    })),
  };
}
const outs = async (code) => (await pathsOf(code)).paths.map((p) => p.out);

/* ============ 新規欠陥1：bdb のブレークポイント登録表が漏れない ============ */

test('F2掃引 bdb.Breakpoint の構築は通ったパスにだけ残る（bpbynumber）', async () => {
  const code = `import bdb
x = input()
if x == "a":
    bdb.Breakpoint("f.py", 10)
print(len(bdb.Breakpoint.bpbynumber))`;
  // バッチ53 CAT-R10-05 是正：実 CPython 3.12.3 の bpbynumber は番号1始まりで
  // index 0 が None のため、長さは「作成数＋1」（初期状態で [None]・長さ1）。
  assert.deepEqual(await outs(code), ['2', '1']);
});

test('F2掃引 Bdb.set_break は通ったパスにだけ残る（get_all_breaks）', async () => {
  const code = `import bdb
b = bdb.Bdb()
x = input()
if x == "a":
    b.set_break("f.py", 10)
print(len(b.get_all_breaks()))`;
  assert.deepEqual(await outs(code), ['1', '0']);
});

test('F2掃引 ブレークポイントは次の実行へ残らない（跨ぎ）', async () => {
  await pathsOf('import bdb\nbdb.Breakpoint("f.py", 10)');
  // バッチ53 CAT-R10-05 是正：初期状態は実 CPython 3.12.3 どおり [None]（長さ1）。
  assert.deepEqual(await outs('import bdb\nprint(len(bdb.Breakpoint.bpbynumber))'), ['1']);
});

test('F2掃引 ブレークポイント番号は実行ごとに 1 から始まる', async () => {
  await pathsOf('import bdb\nbdb.Breakpoint("f.py", 10)');
  assert.deepEqual(await outs('import bdb\nbp = bdb.Breakpoint("g.py", 20)\nprint(bp.number)'), ['1']);
});

/* ============ F2 保持確認（第1試行の表面を新しい形状で再実測） ============ */

test('保持 codecs.register の検索関数は通ったパスにだけ効く', async () => {
  const code = `import codecs
def s(name):
    if name == "mycodec":
        return codecs.lookup("utf-8")
    return None
x = input()
if x == "a":
    codecs.register(s)
print(codecs.lookup("mycodec").name)`;
  const { paths } = await pathsOf(code);
  assert.equal(paths[0].out, 'utf-8');
  assert.ok(paths[1].err && paths[1].err.includes('LookupError'));
});

test('保持 keyword.kwlist への追加は通ったパスにだけ残る（定数の原状復元）', async () => {
  const code = `import keyword
x = input()
if x == "a":
    keyword.kwlist.append("zzz")
print("zzz" in keyword.kwlist, len(keyword.kwlist))`;
  assert.deepEqual(await outs(code), ['True 36', 'False 35']);
});

test('保持 html.entities.html5 への追加は通ったパスにだけ残る', async () => {
  const code = `import html.entities
x = input()
if x == "a":
    html.entities.html5["zzz;"] = 65
print("zzz;" in html.entities.html5)`;
  assert.deepEqual(await outs(code), ['True', 'False']);
});

test('保持 gc.garbage への追加は通ったパスにだけ残る', async () => {
  const code = `import gc
x = input()
if x == "a":
    gc.garbage.append(1)
print(len(gc.garbage))`;
  assert.deepEqual(await outs(code), ['1', '0']);
});

test('保持 abc.get_cache_token は register をしたパスでだけ増える', async () => {
  const code = `import abc
import decimal
t0 = abc.get_cache_token()
x = input()
if x == "a":
    abc.ABC.register(decimal.Decimal)
print(abc.get_cache_token() - t0)`;
  assert.deepEqual(await outs(code), ['1', '0']);
});

test('保持 abc.ABC.register の継承登録は通ったパスにだけ効く（parents の原状復元）', async () => {
  const code = `import abc
import decimal
x = input()
if x == "a":
    abc.ABC.register(decimal.Decimal)
print(isinstance(decimal.Decimal('1'), abc.ABC))`;
  assert.deepEqual(await outs(code), ['True', 'False']);
});

test('保持 difflib.HtmlDiff の接頭辞カウンタはパスごとに独立', async () => {
  const code = `import difflib
x = input()
if x == "a":
    h = difflib.HtmlDiff()
    h.make_file(["a"], ["b"])
h2 = difflib.HtmlDiff()
out = h2.make_file(["a"], ["b"])
print("from0_" in out, "from1_" in out)`;
  assert.deepEqual(await outs(code), ['False True', 'True False']);
});

/* ============ del の兄弟面 ============ */

test('del 兄弟面 標準ライブラリのクラス属性の del は分岐内でも墓標が立つ', async () => {
  const code = `import bdb
x = input()
if x == "a":
    del bdb.Breakpoint.bpbynumber
print(bdb.Breakpoint.bpbynumber)`;
  const { paths } = await pathsOf(code);
  assert.ok(paths[0].err && paths[0].err.includes('AttributeError'));
  // バッチ53 CAT-R10-05 是正：初期状態は実 CPython 3.12.3 どおり [None]。
  assert.equal(paths[1].out, '[None]');
});

test('del 兄弟面 del の後に再 import しても属性は戻らない', async () => {
  const code = `import string
del string.digits
import string
print(string.digits)`;
  const { paths } = await pathsOf(code);
  assert.equal(paths.length, 1);
  assert.ok(paths[0].err && paths[0].err.includes('AttributeError'));
});

/* ============ 引き継ぎ裁定(ii)：getattr／hasattr／setattr／delattr が標準ライブラリの値を見る ============ */

test('裁定ii hasattr は標準ライブラリクラス値の classAttrs を見る（uuid.SafeUUID.safe）', async () => {
  const code = `import uuid
print(hasattr(uuid.SafeUUID, 'safe'))
print(getattr(uuid.SafeUUID, 'safe', 'FB'))`;
  assert.deepEqual(await outs(code), ['True\nSafeUUID.safe']);
});

test('裁定ii hasattr は標準ライブラリインスタンスのメソッドを見る', async () => {
  const code = `import decimal
d = decimal.Decimal('1.5')
print(hasattr(d, 'as_tuple'))
print(hasattr(d, 'is_finite'))`;
  assert.deepEqual(await outs(code), ['True\nTrue']);
});

test('裁定ii hasattr／getattr はモジュールの属性を見る', async () => {
  const code = `import string
print(hasattr(string, 'digits'))
print(getattr(string, 'digits', 'FB'))`;
  assert.deepEqual(await outs(code), ['True\n0123456789']);
});

test('裁定ii hasattr は標準ライブラリクラスのメソッド・クラス属性を見る', async () => {
  const code = `import bdb
import datetime
print(hasattr(bdb.Bdb, 'set_break'))
print(hasattr(bdb.Breakpoint, 'bpbynumber'))
print(hasattr(datetime.date, 'min'))
print(hasattr(datetime.date(2020, 1, 2), 'year'))`;
  assert.deepEqual(await outs(code), ['True\nTrue\nTrue\nTrue']);
});

test('裁定ii 取得中に AttributeError が出る属性は hasattr で False（ZipInfo._for_archive）', async () => {
  const code = `import zipfile
zi = zipfile.ZipInfo('a.txt')
print(hasattr(zi, '_for_archive'))
print(getattr(zi, '_for_archive', 'none'))`;
  assert.deepEqual(await outs(code), ['False\nnone']);
  const direct = await pathsOf(`import zipfile
zi = zipfile.ZipInfo('a.txt')
print(zi._for_archive)`);
  assert.ok(direct.paths[0].err && direct.paths[0].err.includes('AttributeError'));
});

test('裁定ii setattr／delattr はモジュール属性にドット代入・del 文と同じく効く', async () => {
  const code = `import string
setattr(string, 'myx', 42)
print(string.myx)
delattr(string, 'myx')
print(hasattr(string, 'myx'))`;
  assert.deepEqual(await outs(code), ['42\nFalse']);
});

test('裁定ii setattr は標準ライブラリインスタンスの検証付き属性に効く（Context.prec）', async () => {
  const code = `import decimal
c = decimal.Context(prec=9)
setattr(c, 'prec', 4)
print(c.prec)`;
  assert.deepEqual(await outs(code), ['4']);
});

test('裁定ii delattr はモジュール属性・クラス属性を del 文と同じく消す', async () => {
  const m = await pathsOf(`import string
delattr(string, 'digits')
print(string.digits)`);
  assert.ok(m.paths[0].err && m.paths[0].err.includes('AttributeError'));
  const c = await pathsOf(`import bdb
delattr(bdb.Breakpoint, 'bpbynumber')
print(bdb.Breakpoint.bpbynumber)`);
  assert.ok(c.paths[0].err && c.paths[0].err.includes('AttributeError'));
});

/* ============ 引き継ぎ裁定(i)：decimal.localcontext ============ */

test('裁定i 手動の __enter__／__exit__ 呼び出しは実物どおり効く（実装の対照）', async () => {
  const code = `import decimal
cm = decimal.localcontext()
c = cm.__enter__()
c.prec = 3
print(decimal.Decimal(1) / decimal.Decimal(3))
cm.__exit__(None, None, None)
print(decimal.Decimal(1) / decimal.Decimal(3))`;
  assert.deepEqual(await outs(code), ['0.333\n0.3333333333333333333333333333']);
});

test('裁定i with 形は模型限界（外側のまま）だが無言にしない（注意が出る）', async () => {
  const code = `import decimal
ctx3 = decimal.Context(prec=3)
with decimal.localcontext(ctx3):
    print(decimal.Decimal(1) / decimal.Decimal(3))
print(decimal.Decimal(1) / decimal.Decimal(3))`;
  const { paths } = await pathsOf(code);
  assert.equal(paths.length, 1);
  // エンジンはネイティブ値の __enter__／__exit__ を呼ばないため、切り替えは
  // 再現されず外側（prec 28）のままになる。これが模型限界としての現行値。
  assert.equal(paths[0].out, '0.3333333333333333333333333333\n0.3333333333333333333333333333');
  assert.ok(paths[0].trace.includes('__enter__') && paths[0].trace.includes('再現しません'));
});

test('裁定i ユーザー定義のコンテキストマネージャでは注意は出ない（__enter__ が実際に呼ばれる）', async () => {
  const code = `class CM:
    def __enter__(self):
        return 42
    def __exit__(self, *a):
        return False
with CM() as v:
    print(v)`;
  const { paths } = await pathsOf(code);
  assert.equal(paths[0].out, '42');
  assert.ok(!paths[0].trace.includes('再現しません'));
});

/* ============ 新規欠陥3：sched の連番はスケジューラごと ============ */

test('sched 連番はスケジューラごとに 0 から始まる（CPython 対照）', async () => {
  const code = `import sched
def tf():
    return 0
def dl(s):
    pass
s1 = sched.scheduler(tf, dl)
s2 = sched.scheduler(tf, dl)
e1 = s1.enter(10, 1, dl)
e2 = s2.enter(10, 1, dl)
print(e1.sequence, e2.sequence)`;
  assert.deepEqual(await outs(code), ['0 0']);
});
