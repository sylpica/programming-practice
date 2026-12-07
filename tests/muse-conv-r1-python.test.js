/* 収束判定ラウンド1（Python レーン）で発見・修正した新規欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3 との差分照合で確認した実態に固定する。
 * - D-1 注釈の意味論：モジュール注釈の評価・保存と __annotations__、
 *   関数注釈の定義時評価、PEP 563（from __future__ import annotations）
 * - D-2 os.utime：未確定・不正な ns／times 要素を 0 に潰さない
 * - D-3 仮想 FS のアンカー（'/' と '/tmp'）は削除・移動できない（EBUSY）
 * - D-4 ユーザ定義クラスの __fspath__ を os.fspath／VFS／os.path が呼ぶ
 * - D-5 標準ライブラリ例外の type(e)／e.__class__ は登録済みクラス値
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null };
}

test('D-1 モジュール注釈は評価・保存され、裸の注釈は名前を作らない', async () => {
  const r = await runApp("x: int = 5\ny: str\nprint(__annotations__)\nprint('y' in globals(), x)");
  assert.equal(r.exc, null);
  assert.equal(r.out, "{'x': <class 'int'>, 'y': <class 'str'>}\nFalse 5");
});

test('D-1 モジュール注釈の未定義名はその場で NameError', async () => {
  assert.equal((await runApp('x: Undefined = 5')).exc, 'NameError');
  assert.equal((await runApp('y: Undefined')).exc, 'NameError');
});

test('D-1 関数注釈は定義時に評価される（未定義名は def の時点で NameError）', async () => {
  const r = await runApp('def g(a: Undefined) -> Undefined:\n    return a\nprint("defined")');
  assert.equal(r.exc, 'NameError');
  assert.equal(r.out, '');
});

test('D-1 関数 __annotations__ は定義時に確定した値を返す', async () => {
  const r = await runApp("def f(a: int, b: 'str') -> bool:\n    return True\nprint(f.__annotations__)\nprint(f(1, 'x'))");
  assert.equal(r.exc, null);
  assert.equal(r.out, "{'a': <class 'int'>, 'b': 'str', 'return': <class 'bool'>}\nTrue");
  const r2 = await runApp('def g():\n    pass\nprint(g.__annotations__)');
  assert.equal(r2.out, '{}');
});

test('D-1 関数ローカルの注釈は評価されない（PEP 526）', async () => {
  const r = await runApp('def f():\n    x: Undefined\n    return 7\nprint(f())');
  assert.equal(r.exc, null);
  assert.equal(r.out, '7');
});

test('D-1 PEP 563：注釈は評価されず文字列として保存される', async () => {
  const code = 'from __future__ import annotations\n'
    + 'x: UndefinedName\n'
    + 'y: dict[str, int] = {}\n'
    + 'def f(a: AlsoUndefined) -> UndefinedReturn:\n    return a\n'
    + 'print(__annotations__)\nprint(f.__annotations__)\nprint(f(3))';
  const r = await runApp(code);
  assert.equal(r.exc, null);
  assert.equal(r.out, "{'x': 'UndefinedName', 'y': 'dict[str, int]'}\n{'a': 'AlsoUndefined', 'return': 'UndefinedReturn'}\n3");
  const r2 = await runApp('from __future__ import annotations\nx: int = 5\nprint(__annotations__)');
  assert.equal(r2.out, "{'x': 'int'}");
});

test('D-1 クラス注釈は従来どおり __annotations__ に集まる（回帰防止）', async () => {
  const r = await runApp('class C:\n    x: int = 1\n    y: str\nprint(C.__annotations__)');
  assert.equal(r.exc, null);
  assert.equal(r.out, "{'x': <class 'int'>, 'y': <class 'str'>}");
});

const VFS_SETUP = "import os\nfd = os.open('/tmp/f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\n";

test('D-2 utime ns= の範囲内の値はそのまま反映される', async () => {
  const r = await runApp(VFS_SETUP + "os.utime('/tmp/f', ns=(1111111111, 2222222222))\nst = os.stat('/tmp/f')\nprint(st.st_atime_ns, st.st_mtime_ns)");
  assert.equal(r.exc, null);
  assert.equal(r.out, '1111111111 2222222222');
});

test('D-2 utime の未確定・不正な要素を 0 に潰さず TypeError にする', async () => {
  const huge = await runApp(VFS_SETUP + "os.utime('/tmp/f', ns=(1111111111, 2222222222))\ntry:\n    os.utime('/tmp/f', ns=(111111111111111111, 2))\nexcept TypeError:\n    print('TypeError')\nprint(os.stat('/tmp/f').st_atime_ns)");
  assert.equal(huge.out, 'TypeError\n1111111111');
  const flt = await runApp(VFS_SETUP + "try:\n    os.utime('/tmp/f', ns=(1.5, 2))\nexcept TypeError:\n    print('TypeError')");
  assert.equal(flt.out, 'TypeError');
  const badTimes = await runApp(VFS_SETUP + "try:\n    os.utime('/tmp/f', ('a', 2))\nexcept TypeError:\n    print('TypeError')");
  assert.equal(badTimes.out, 'TypeError');
});

test('D-3 removedirs はアンカー /tmp を残し、その後の操作が続く', async () => {
  const r = await runApp("import os\nos.makedirs('/tmp/x/y/z')\nos.removedirs('/tmp/x/y/z')\nprint(os.path.exists('/tmp'), sorted(os.listdir('/')))\nos.mkdir('/tmp/keep')\nprint(sorted(os.listdir('/tmp')))");
  assert.equal(r.exc, null);
  assert.equal(r.out, "True ['tmp']\n['keep']");
});

test('D-3 アンカーへの rmdir／rename／rmtree は EBUSY(16)、unlink は EISDIR(21)', async () => {
  const code = 'import os, shutil\n'
    + "try:\n    os.rmdir('/tmp')\nexcept OSError as e:\n    print(e.errno)\n"
    + "try:\n    os.rmdir('/')\nexcept OSError as e:\n    print(e.errno)\n"
    + "try:\n    os.rename('/tmp', '/q')\nexcept OSError as e:\n    print(e.errno)\n"
    + "try:\n    shutil.rmtree('/tmp')\nexcept OSError as e:\n    print(e.errno)\n"
    + "try:\n    os.unlink('/')\nexcept OSError as e:\n    print(e.errno)\n"
    + "print(os.path.exists('/tmp'))";
  const r = await runApp(code);
  assert.equal(r.exc, null);
  assert.equal(r.out, '16\n16\n16\n16\n21\nTrue');
});

const FSPATH_CLASS = 'class P:\n    def __fspath__(self):\n        return \'/tmp/f\'\n';

test('D-4 os.fspath と VFS・os.path がユーザ定義 __fspath__ を呼ぶ', async () => {
  const code = 'import os\n' + FSPATH_CLASS
    + "fd = os.open(P(), os.O_WRONLY | os.O_CREAT)\nos.close(fd)\n"
    + 'print(os.fspath(P()), os.path.exists(P()))\n'
    + "print(os.path.join(P(), 'x'), os.path.basename(P()))\n"
    + 'print(os.fsencode(P()))';
  const r = await runApp(code);
  assert.equal(r.exc, null);
  assert.equal(r.out, "/tmp/f True\n/tmp/f/x f\nb'/tmp/f'");
});

test('D-4 __fspath__ の無い値・不正な戻り値・インスタンス属性は TypeError', async () => {
  const noMethod = await runApp("import os\nclass Q:\n    pass\nprint(os.fspath(Q()))");
  assert.equal(noMethod.exc, 'TypeError');
  const badReturn = await runApp("import os\nclass R:\n    def __fspath__(self):\n        return 42\nprint(os.fspath(R()))");
  assert.equal(badReturn.exc, 'TypeError');
  const instAttr = await runApp("import os\nclass S:\n    pass\ndef getp(self):\n    return '/tmp/f'\ns = S()\ns.__fspath__ = getp\nprint(os.fspath(s))");
  assert.equal(instAttr.exc, 'TypeError');
});

test('D-5 標準ライブラリ例外の type(e) は登録済みクラス値そのもの', async () => {
  const code = VFS_SETUP.replace('import os', 'import os, shutil')
    + "try:\n    shutil.copy('/tmp/f', '/tmp/f')\nexcept Exception as e:\n"
    + '    print(type(e).__name__, type(e).__qualname__, type(e).__module__)\n'
    + '    print(type(e) is shutil.SameFileError, e.__class__ is shutil.SameFileError)';
  const r = await runApp(code);
  assert.equal(r.exc, null);
  assert.equal(r.out, 'SameFileError SameFileError shutil\nTrue True');
  const j = await runApp("import json\ntry:\n    json.loads('{bad')\nexcept Exception as e:\n    print(type(e).__name__, type(e) is json.JSONDecodeError)");
  assert.equal(j.out, 'JSONDecodeError True');
});
