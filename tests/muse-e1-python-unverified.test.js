/* 拡張フェーズ E1（Python 未検証の解消）：対応化した 513 件の例題を
 * CPython 3.12.3 実走の期待結果（muse-e1-expected.js）と差分照合する。
 * 比較規則は監査パイプラインと同一：出力はアドレス正規化のうえ完全一致、
 * 例外はクラス名一致、未検証注記（UNK の関与）が無いこと。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { E1_EXPECTED } from './muse-e1-expected.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const ADDR = /0x[0-9a-fA-F]+/g;
const norm = (s) => (s || '').replace(ADDR, '0xADDR');

function appExcClass(message) {
  if (!message) return null;
  const m = /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(message);
  return m ? m[1].split('.').pop() : null;
}

test('E1 対応化項目：例題の実走照合（CPython 3.12.3 実測）', async () => {
  const names = Object.keys(E1_EXPECTED);
  assert.equal(names.length, 513);
  const failures = [];
  for (const name of names) {
    const exp = E1_EXPECTED[name];
    let r;
    try {
      r = await py.simulate(exp.example, structuredClone(py.model.defaults));
    } catch (e) {
      failures.push(name + ': simulate 例外 ' + e.message);
      continue;
    }
    const p = r.paths[0];
    if (!p) { failures.push(name + ': パスなし'); continue; }
    const out = norm((p.outputs || []).map((o) => o.text).join('\n'));
    const expOut = norm((exp.stdout || '').replace(/\n+$/, ''));
    if (out !== expOut) failures.push(name + `: 出力 real=${JSON.stringify(expOut)} app=${JSON.stringify(out)}`);
    const aExc = appExcClass(p.error ? p.error.message : null);
    if (aExc !== (exp.exc || null)) failures.push(name + `: 例外 real=${exp.exc} app=${aExc}`);
    const steps = JSON.stringify(r.paths.flatMap((x) => x.steps || []));
    if (steps.includes('未検証です。結果を確定しません')) failures.push(name + ': 未検証注記（UNK）が関与');
    if ((p.outputs || []).some((o) => o.text.includes('実行時に決まる'))) failures.push(name + ': 出力に UNK が関与');
  }
  assert.deepEqual(failures, []);
});
