/* 収束判定ラウンド第5試行 CATALOG レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）との照合で確認した実態に固定する。
 *
 * - unittest.TextTestResult.getDescription：実 CPython 3.12.3 では
 *   unittest/runner.py の TextTestResult が getDescription を定義し、基底の
 *   TestResult には存在しない。修正バッチ47（統合裁定 C-11）は TestResult
 *   側の登録を除去したが、TextTestResult 側への移設が漏れたため、実在する
 *   属性が虚偽の AttributeError で停止する回帰になっていた。
 *   本モデルの TestCase.shortDescription は常に None のため、実物の
 *   getDescription（doc_first_line があれば併記、無ければ str(test)）は
 *   str(test) を返す分岐が実物一致になる。
 *   対照（実機）：unittest.TestResult.getDescription は AttributeError、
 *   unittest.TextTestResult.getDescription は関数として実在。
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

test('R6 CATALOG：TextTestResult.getDescription はクラス参照で解決する', async () => {
  const r = await runApp('import unittest\nprint(unittest.TextTestResult.getDescription)');
  assert.equal(r.exc, null, r.raw);
  assert.ok(r.out.includes('getDescription'), r.out);
});

test('R6 CATALOG：TestResult.getDescription は実機どおり AttributeError で停止する（バッチ47是正の保持）', async () => {
  const r = await runApp('import unittest\nprint(unittest.TestResult.getDescription)');
  assert.equal(r.exc, 'AttributeError', r.raw);
  assert.ok(r.raw.includes('getDescription'), r.raw);
});

test('R6 CATALOG：TextTestResult インスタンスの getDescription は str(test) を返す', async () => {
  const r = await runApp("import unittest\ncase = unittest.TestCase('testSomething')\nresult = unittest.TextTestResult(None, True, 1)\nprint(str(case))\nprint(result.getDescription(case))");
  assert.equal(r.exc, null, r.raw);
  const lines = r.out.split('\n');
  assert.equal(lines.length, 2, r.out);
  assert.equal(lines[1], lines[0], 'getDescription は shortDescription=None のモデル規約で str(test) と一致するはず');
});
