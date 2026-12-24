/* バッチ109 CAT：OVER 家族（除去操作×UNK キー世界の喪失）の固定テスト。
 * オラクルは実 CPython 3.12.3 の世界列挙（afuzz 正本：conv-r38-evidence/afuzz.md）。
 * - difference_update の単一未確定衝突形はパス分岐で除去世界を列挙する
 *   （N38S-057／085／088 はオラクル集合と完全一致まで回復）。
 * - スナップショット dict の bool 消費は、削除記録／条件付きエントリが
 *   ある形で「全エントリ消去世界」を落とさない（N38D-125／209 は
 *   誤確定 True → 未確定への安全側退避。確定値の捏造をしない）。
 * 未解消（本テストでは固定しない）：N38D-169（多段 pop 後の pop(u,'D')
 * の 'D' 世界欠落）、N38S-001（set.pop 汚染レシーバ経由）。 */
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
    if (p.error) errs.push(String(p.error.message || p.error.category || p.error));
  }
  if (r.error) errs.push(String(r.error.message || r.error.category || r.error));
  return { outs, errs };
}
const UNK_MARK = '実行時に決まる';

test('OVER109 S057: difference_update の除去世界が列挙される {0, 1}', async () => {
  const { outs, errs } = await run("u = int(input())\ns2 = {(1, 1)}\ns2.difference_update({(u, 1)})\nprint(len(s2))");
  assert.deepEqual(errs, []);
  assert.deepEqual([...new Set(outs)].sort(), ['0', '1']);
});

test('OVER109 S085: difference_update 後の update でも {1, 2}', async () => {
  const { outs, errs } = await run("u = int(input())\ns2 = {(1, 1)}\ns2.difference_update({(u, 1)})\ns2.update({(2, 1)})\nprint(len(list(s2)))");
  assert.deepEqual(errs, []);
  assert.deepEqual([...new Set(outs)].sort(), ['1', '2']);
});

test('OVER109 S088: 引数側が具体・レシーバ側が UNK 要素でも {False, True}', async () => {
  const { outs, errs } = await run("u = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(1, 1)})\nprint((u, 1) in s2)");
  assert.deepEqual(errs, []);
  assert.deepEqual([...new Set(outs)].sort(), ['False', 'True']);
});

test('OVER109 D125: clear→setitem→pop(1,既定値) 後の bool(d) が True に誤確定しない', async () => {
  const code = "u = int(input())\nx = int(input())\nd = {u: 'b', x: 'b'}\nd.clear()\nd[u] = 10\nd.pop(1, 'D')\nprint(bool(d))";
  const { outs, errs } = await run(code);
  assert.deepEqual(errs, []);
  assert.ok(outs.length > 0 && outs.every((o) => o.includes(UNK_MARK)), 'bool(d) は {False, True} の世界依存のため未確定でなければならない: ' + JSON.stringify(outs));
});

test('OVER109 D209: setdefault→pop(1) 後の bool(d) が True に誤確定しない', async () => {
  const code = "u = int(input())\nx = int(input())\nd = {u: 10, u: 'b'}\nd.setdefault(x, 'a')\ntry:\n    d.pop(1)\nexcept KeyError:\n    pass\nprint(bool(d))";
  const { outs, errs } = await run(code);
  assert.deepEqual(errs, []);
  assert.ok(outs.length > 0 && outs.every((o) => o.includes(UNK_MARK)), 'bool(d) は {False, True} の世界依存のため未確定でなければならない: ' + JSON.stringify(outs));
});

test('OVER109 最小形: pop(1, 既定値) 後の bool が唯一要素の除去世界を落とさない', async () => {
  const { outs, errs } = await run("u = int(input())\nd = {u: 10}\nd.pop(1, 'D')\nprint(bool(d))");
  assert.deepEqual(errs, []);
  assert.ok(outs.length > 0 && outs.every((o) => o.includes(UNK_MARK)), JSON.stringify(outs));
});

test('OVER109 対照: 記録の無いスナップショットの bool は従来どおり確定する', async () => {
  const { outs, errs } = await run("u = int(input())\nd = {u: 10}\nprint(bool(d))");
  assert.deepEqual(errs, []);
  assert.deepEqual([...new Set(outs)], ['True']);
});

test('OVER109 対照: clear 後の具体キー再格納は len が確定する（確定値の未確定化をしない）', async () => {
  const { outs, errs } = await run("u = int(input())\nd = {u: 10}\nd.clear()\nd[5] = 1\nprint(len(d))");
  assert.deepEqual(errs, []);
  assert.deepEqual([...new Set(outs)], ['1']);
});

test('OVER109 対照: remove の成否分岐（既存挙動）が壊れていない', async () => {
  const { outs, errs } = await run("u = int(input())\ns = {1, 2}\ntry:\n    s.remove(u)\n    print('removed')\nexcept KeyError:\n    print('ke')");
  assert.deepEqual([...new Set(outs)].sort(), ['ke', 'removed']);
});
