/* バッチ113 CAT レーン回帰テスト。
 * (1) RG-1529＋RG-1551：decimal Context の traps／flags（SignalDict）の
 *     読出／del 経路。実 CPython 3.12.3 逐語実測：
 *     - 読出の不正キー（文字列・数値・基底クラス・サブクラス）は
 *       KeyError 'valid values for signals are:...'（代入経路と同一文言）
 *     - del はキーの正当性・ハッシュ可能性を問わず常に
 *       ValueError 'signal keys cannot be deleted'
 *       （正当キー del が無言で成功していた RG-1551 形を含む）
 *     - 代入経路の是正（バッチ109）は保持する。
 * オラクルは実 CPython 3.12.3 の逐語実測（cat-work/probe-traps*.mjs 参照）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const outs = [], errs = [];
  for (const p of r.paths || []) {
    outs.push((p.outputs || []).map((o) => o.text).join('\n'));
    if (p.error) errs.push(String(p.error.message || p.error));
  }
  if (r.error) errs.push(String(r.error.message || r.error));
  return { outs, errs };
}
const SIG_MSG = "KeyError：'valid values for signals are:\n  [InvalidOperation, FloatOperation, DivisionByZero,\n   Overflow, Underflow, Subnormal, Inexact, Rounded,\n   Clamped]'";
const DEL_MSG = 'ValueError：signal keys cannot be deleted';
const PRE = "from decimal import *\nc = getcontext()\n";

test('RG1529 read: traps[InvalidOperation] は True（正当キー読出）', async () => {
  const { outs, errs } = await run(PRE + 'print(c.traps[InvalidOperation])');
  assert.deepEqual(errs, []);
  assert.deepEqual(outs, ['True']);
});

test('RG1529 read: traps[\'x\'] は valid values 文言の KeyError', async () => {
  const { errs } = await run(PRE + "print(c.traps['x'])");
  assert.deepEqual(errs, [SIG_MSG]);
});

test('RG1529 read: traps[5]（数値キー）も valid values 文言の KeyError', async () => {
  const { errs } = await run(PRE + 'print(c.traps[5])');
  assert.deepEqual(errs, [SIG_MSG]);
});

test('RG1529 read: traps[DecimalException]（基底クラス）も KeyError', async () => {
  const { errs } = await run(PRE + 'print(c.traps[DecimalException])');
  assert.deepEqual(errs, [SIG_MSG]);
});

test('RG1529 read: flags[\'x\'] も valid values 文言の KeyError', async () => {
  const { errs } = await run(PRE + "print(c.flags['x'])");
  assert.deepEqual(errs, [SIG_MSG]);
});

test('RG1529 read: 全信号キーの読出は実 CPython の DefaultContext と一致', async () => {
  const { outs, errs } = await run(PRE + 'print([c.traps[k] for k in [InvalidOperation, FloatOperation, DivisionByZero, Overflow, Underflow, Subnormal, Inexact, Rounded, Clamped]])');
  assert.deepEqual(errs, []);
  assert.deepEqual(outs, ['[True, False, True, True, False, False, False, False, False]']);
});

test('RG1529/RG1551 del: 正当キー del traps[InvalidOperation] は ValueError', async () => {
  const { outs, errs } = await run(PRE + "del c.traps[InvalidOperation]\nprint('survived')");
  assert.deepEqual(errs, [DEL_MSG]);
  assert.deepEqual(outs, ['']);
});

test('RG1529 del: 不正キー del traps[\'x\'] も ValueError（KeyError ではない）', async () => {
  const { errs } = await run(PRE + "del c.traps['x']\nprint('survived')");
  assert.deepEqual(errs, [DEL_MSG]);
});

test('RG1529 del: ハッシュ不能キー del traps[[]] も ValueError', async () => {
  const { errs } = await run(PRE + "del c.traps[[]]\nprint('survived')");
  assert.deepEqual(errs, [DEL_MSG]);
});

test('RG1529 del: flags の正当キー del も ValueError', async () => {
  const { errs } = await run(PRE + "del c.flags[InvalidOperation]\nprint('survived')");
  assert.deepEqual(errs, [DEL_MSG]);
});

test('RG1529 del: 変数へ取り出した traps への del も ValueError', async () => {
  const { errs } = await run("from decimal import *\nt = getcontext().traps\ndel t[Overflow]\nprint('survived')");
  assert.deepEqual(errs, [DEL_MSG]);
});

test('RG1529 set保持: 代入の不正キーは従来どおり valid values 文言の KeyError', async () => {
  const { errs } = await run(PRE + "c.traps['x'] = True\nprint('survived')");
  assert.deepEqual(errs, [SIG_MSG]);
});

test('RG1529 set→read: 正当な代入は読出へ反映される', async () => {
  const { outs, errs } = await run(PRE + 'c.traps[InvalidOperation] = False\nprint(c.traps[InvalidOperation])');
  assert.deepEqual(errs, []);
  assert.deepEqual(outs, ['False']);
});

test('RG1529 非干渉: 素 dict の読出・del・KeyError 文言は不変', async () => {
  const a = await run("d = {'x': 1}\nprint(d['x'])\ndel d['x']\nprint(len(d))");
  assert.deepEqual(a.errs, []);
  assert.deepEqual(a.outs, ['1\n0']);
  const b = await run("d = {'x': 1}\nprint(d['y'])");
  assert.deepEqual(b.errs, ["KeyError：キー 'y' は辞書にありません"]);
});

test('RG1529 非干渉: traps の in／get／len は素 dict と同じ作法', async () => {
  const { outs, errs } = await run(PRE + "print(InvalidOperation in c.traps, 'x' in c.traps, c.traps.get('x'), len(c.traps))");
  assert.deepEqual(errs, []);
  assert.deepEqual(outs, ['True False None 9']);
});
