/* 収束判定ラウンド第6試行 CATALOG レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）との照合で確認した実態に固定する。
 *
 * - tempfile.SpooledTemporaryFile.peek：実 CPython 3.12.3 では
 *   SpooledTemporaryFile は peek を公開しない（土台の _BufferedRandom は
 *   持つが、ラッパーは両状態とも AttributeError、hasattr は False）。
 *   修正バッチ48（PY-REF F-D）は「呼び出すと AttributeError を送出する
 *   スタブメソッド」として登録したため、呼び出し面は是正されたが、
 *   裸の参照（f.peek／クラス参照）と hasattr が解決してしまい、
 *   存在しない属性の存在を捏造していた（C-11 逆照合で res_notreal に
 *   残存し続けた理由）。本修正で登録自体を取り除き、属性不在の
 *   汎用経路で全表面を実物一致させた。
 *   対照（実機）：io.BufferedReader.peek は実在し解決する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

test('R7 CATALOG：SpooledTemporaryFile.peek はクラス参照でも AttributeError', async () => {
  const r = await runApp('import tempfile\nprint(tempfile.SpooledTemporaryFile.peek)');
  assert.equal(r.exc, 'AttributeError', r.raw);
  assert.ok(r.raw.includes('peek'), r.raw);
});

test('R7 CATALOG：SpooledTemporaryFile.peek はインスタンス参照でも AttributeError（ロールオーバー前後）', async () => {
  const pre = await runApp('import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=100)\nprint(f.peek)');
  assert.equal(pre.exc, 'AttributeError', pre.raw);
  const post = await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=4)\nf.write(b'0123456789')\nprint(f.peek)");
  assert.equal(post.exc, 'AttributeError', post.raw);
});

test('R7 CATALOG：SpooledTemporaryFile.peek の呼び出しは前後とも AttributeError（バッチ48 F-D の保持）', async () => {
  const pre = await runApp('import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=100)\nf.peek(1)');
  assert.equal(pre.exc, 'AttributeError', pre.raw);
  const post = await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=4)\nf.write(b'0123456789')\nf.peek(1)");
  assert.equal(post.exc, 'AttributeError', post.raw);
});

test('R7 CATALOG：hasattr(SpooledTemporaryFile, peek) は前後とも False', async () => {
  const pre = await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=100)\nprint(hasattr(f, 'peek'))");
  assert.equal(pre.exc, null, pre.raw);
  assert.equal(pre.out, 'False');
  const post = await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=4)\nf.write(b'0123456789')\nprint(hasattr(f, 'peek'))");
  assert.equal(post.exc, null, post.raw);
  assert.equal(post.out, 'False');
});

test('R7 CATALOG：対照 io.BufferedReader.peek は実在属性として解決する（fileClassDef 側は不変）', async () => {
  const r = await runApp('import io\nprint(io.BufferedReader.peek)');
  assert.equal(r.exc, null, r.raw);
  assert.ok(r.out.includes('peek'), r.out);
});

test('R7 CATALOG：対照 SpooledTemporaryFile 自体の読み書きは従来どおり動作する', async () => {
  const r = await runApp("import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=3)\nf.write(b'abcd')\nf.seek(0)\nprint(f.read())");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "b'abcd'");
});
