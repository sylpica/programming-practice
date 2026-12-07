// バッチ100 A2F フィニッシャー：statistics.median の奇数個形の是正固定テスト。
// 欠陥（verify-a2 新規発見・既存）：median(['b','a','c']) がソートせず中央要素
// 'a' を返していた（実 CPython 3.12.3 はソート後の中央 'b'）。根本原因は
// sortValues／compareValues が ctx.compare の戻り値（エンジンの BOOL 値）を
// === true で判定していたこと。median_low／high／要素がリストの形も同根。
// 期待値は全て実 CPython 3.12.3 の実測（fix100-a2f-oracle.py）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join('\n');
};
const errKind = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length, code);
  return es[0].message;
};

test('fix100-a2f median はソートしたコピーから中央を取る（文字列・奇数個）', async () => {
  assert.equal(await out1("import statistics\nprint(statistics.median(['b', 'a', 'c']))"), 'b');
  assert.equal(await out1("import statistics\nprint(statistics.median(['c', 'a', 'b']))"), 'b');
  assert.equal(await out1("import statistics\nprint(statistics.median(['a', 'b', 'c']))"), 'b');
  assert.equal(await out1("import statistics\nprint(statistics.median(['c', 'a', 'b', 'd', 'e']))"), 'c');
  // リスト要素（順序付け可能）もソートされる
  assert.equal(await out1('import statistics\nprint(statistics.median([[2], [1], [3]]))'), '[2]');
});

test('fix100-a2f median 数値（奇数・偶数・逆順・float）は従来どおり', async () => {
  assert.equal(await out1('import statistics\nprint(statistics.median([3, 1, 2]))'), '2');
  assert.equal(await out1('import statistics\nprint(statistics.median([5, 4, 3, 2, 1]))'), '3');
  assert.equal(await out1('import statistics\nprint(statistics.median([4, 1, 3, 2]))'), '2.5');
  assert.equal(await out1('import statistics\nprint(statistics.median([2.5, 1.5, 3.5, 0.5]))'), '2.0');
  assert.equal(await out1('import statistics\nprint(statistics.median([10, -5, 3]))'), '3');
  // 入力リストは書き換えない（ソートはコピー側）
  assert.equal(await out1('import statistics\nx = [3, 1, 2]\nprint(statistics.median(x), x)'), '2 [3, 1, 2]');
});

test('fix100-a2f median 偶数個の非数値は PYI2-01 是正どおり TypeError', async () => {
  assert.match(await errKind("import statistics\nprint(statistics.median(['d', 'b', 'a', 'c']))"), /^TypeError：unsupported operand type\(s\) for \/: 'str' and 'int'/);
  assert.match(await errKind("import statistics\nprint(statistics.median(['b', 'a']))"), /^TypeError：unsupported operand type\(s\) for \/: 'str' and 'int'/);
  assert.match(await errKind("import statistics\nprint(statistics.median(['banana', 'apple', 'cherry', 'date']))"), /^TypeError：unsupported operand type\(s\) for \/: 'str' and 'int'/);
  assert.match(await errKind('import statistics\nprint(statistics.median([[2], [1]]))'), /^TypeError：unsupported operand type\(s\) for \/: 'list' and 'int'/);
});

test('fix100-a2f median_low／median_high もソート後の要素を返す（同根是正）', async () => {
  assert.equal(await out1("import statistics\nprint(statistics.median_low(['c', 'a', 'b']))"), 'b');
  assert.equal(await out1("import statistics\nprint(statistics.median_high(['c', 'a', 'b']))"), 'b');
  assert.equal(await out1("import statistics\nprint(statistics.median_low(['d', 'b', 'a', 'c']))"), 'b');
  assert.equal(await out1("import statistics\nprint(statistics.median_high(['d', 'b', 'a', 'c']))"), 'c');
  assert.equal(await out1('import statistics\nprint(statistics.median_low([3, 1, 2, 4]))'), '2');
  assert.equal(await out1('import statistics\nprint(statistics.median_high([3, 1, 2, 4]))'), '3');
});

test('fix100-a2f median_grouped はソート済みデータで従来どおり', async () => {
  assert.equal(await out1('import statistics\nprint(statistics.median_grouped([3, 1, 2]))'), '2.0');
  assert.equal(await out1('import statistics\nprint(statistics.median_grouped([5, 1, 4, 2, 3]))'), '3.0');
  assert.equal(await out1('import statistics\nprint(statistics.median_grouped([4, 1, 3, 2]))'), '2.5');
  assert.equal(await out1('import statistics\nprint(statistics.median_grouped([2, 2, 1, 3]))'), '2.0');
  // 文字列は float 化の段階で実 CPython どおり TypeError
  assert.match(await errKind("import statistics\nprint(statistics.median_grouped(['b', 'a', 'c']))"), /^TypeError：Value cannot be converted to a float/);
});

test('fix100-a2f 順序付け不能な混在・空リスト・未確定入力', async () => {
  // 数値と文字列の混在は実 CPython どおり TypeError（文言はエンジン汎用形）
  assert.match(await errKind("import statistics\nprint(statistics.median([1, 'a', 2]))"), /^TypeError：/);
  assert.match(await errKind("import statistics\nprint(statistics.median([1, 2, 'a', 'b']))"), /^TypeError：/);
  assert.match(await errKind("import statistics\nprint(statistics.median_low([1, 'a']))"), /^TypeError：/);
  // 空リストは StatisticsError
  assert.match(await errKind('import statistics\nprint(statistics.median([]))'), /^statistics\.StatisticsError：no median for empty data/);
  assert.match(await errKind('import statistics\nprint(statistics.median_low([]))'), /^statistics\.StatisticsError：no median for empty data/);
  assert.match(await errKind('import statistics\nprint(statistics.median_grouped([]))'), /^statistics\.StatisticsError：no median for empty data/);
  // 未確定→誤値チェック：未確定値を含む入力は未確定のまま（確定値を返さない）
  const unk = await out1('import statistics, inspect\nprint(statistics.median([1, 2, inspect.signature(len)]))');
  assert.match(unk, /実行時に決まる/);
});
