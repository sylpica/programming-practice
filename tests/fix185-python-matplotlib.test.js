/* バッチ185（グラフ機能バッチ）Python レーン：matplotlib.pyplot 基本形の
 * chart spec をデータ構造レベルで検証する。高度バンドル（advanced-engine）
 * を読み込むため、matplotlib のレジストリ登録はこのプロセス内でのみ有効。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code, model) => py.simulate(code, model || structuredClone(py.model.defaults));
const charts = (r) => r.paths[0]?.charts || [];
const outs = (r) => (r.paths[0]?.outputs || []).map((o) => o.text);
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);

test('fix185-py: import matplotlib.pyplot as plt + plot/title/labels/legend/show で chart spec が確定する', async () => {
  const r = await run([
    'import matplotlib.pyplot as plt',
    'xs = [1, 2, 3]',
    'ys = [4, 9, 2]',
    'plt.plot(xs, ys, label="測定値")',
    'plt.title("測定結果")',
    'plt.xlabel("回数")',
    'plt.ylabel("値")',
    'plt.legend()',
    'plt.show()',
  ].join('\n'));
  assert.deepEqual(errs(r), []);
  const cs = charts(r);
  assert.equal(cs.length, 1);
  assert.equal(cs[0].source, 'python');
  assert.equal(cs[0].type, 'line');
  assert.equal(cs[0].title, '測定結果');
  assert.equal(cs[0].xlabel, '回数');
  assert.equal(cs[0].ylabel, '値');
  assert.deepEqual(cs[0].series, [{ label: '測定値', points: [[1, 4], [2, 9], [3, 2]] }]);
  assert.equal(typeof cs[0].note, 'string');
});

test('fix185-py: plot(y のみ) は x を 0 始まりの連番にする', async () => {
  const r = await run('import matplotlib.pyplot as plt\nplt.plot([10, 20, 30])\nplt.show()');
  assert.deepEqual(errs(r), []);
  const cs = charts(r);
  assert.equal(cs.length, 1);
  assert.deepEqual(cs[0].series, [{ label: null, points: [[0, 10], [1, 20], [2, 30]] }]);
  assert.equal(cs[0].title, null);
  assert.equal(cs[0].xlabel, null);
  assert.equal(cs[0].ylabel, null);
});

test('fix185-py: from matplotlib import pyplot as plt の形', async () => {
  const r = await run('from matplotlib import pyplot as plt\nplt.plot([1, 2], [3, 4])\nplt.show()');
  assert.deepEqual(errs(r), []);
  assert.equal(charts(r).length, 1);
  assert.deepEqual(charts(r)[0].series[0].points, [[1, 3], [2, 4]]);
});

test('fix185-py: from matplotlib.pyplot import plot, show の形', async () => {
  const r = await run('from matplotlib.pyplot import plot, show\nplot([5, 6], label="単独")\nshow()');
  assert.deepEqual(errs(r), []);
  const cs = charts(r);
  assert.equal(cs.length, 1);
  assert.deepEqual(cs[0].series, [{ label: '単独', points: [[0, 5], [1, 6]] }]);
});

test('fix185-py: import matplotlib.pyplot（別名なし）の属性チェーン', async () => {
  const r = await run('import matplotlib.pyplot\nmatplotlib.pyplot.plot([1], [2])\nmatplotlib.pyplot.show()');
  assert.deepEqual(errs(r), []);
  assert.equal(charts(r).length, 1);
  assert.deepEqual(charts(r)[0].series[0].points, [[1, 2]]);
});

test('fix185-py: scatter は type=scatter になる', async () => {
  const r = await run('import matplotlib.pyplot as plt\nplt.scatter([1, 2], [7, 8], label="点")\nplt.show()');
  assert.deepEqual(errs(r), []);
  const cs = charts(r);
  assert.equal(cs.length, 1);
  assert.equal(cs[0].type, 'scatter');
  assert.deepEqual(cs[0].series, [{ label: '点', points: [[1, 7], [2, 8]] }]);
});

test('fix185-py: bar は文字列カテゴリを x に持つ type=bar になる', async () => {
  const r = await run('import matplotlib.pyplot as plt\nplt.bar(["春", "夏", "秋"], [3, 9, 5], label="売上")\nplt.show()');
  assert.deepEqual(errs(r), []);
  const cs = charts(r);
  assert.equal(cs.length, 1);
  assert.equal(cs[0].type, 'bar');
  assert.deepEqual(cs[0].series, [{ label: '売上', points: [['春', 3], ['夏', 9], ['秋', 5]] }]);
});

test('fix185-py: legend([ラベル]) で系列へ凡例ラベルを付けられる', async () => {
  const r = await run('import matplotlib.pyplot as plt\nplt.plot([1, 2])\nplt.plot([3, 4])\nplt.legend(["甲", "乙"])\nplt.show()');
  assert.deepEqual(errs(r), []);
  assert.deepEqual(charts(r)[0].series.map((s) => s.label), ['甲', '乙']);
});

test('fix185-py: show() を複数回呼ぶと chart が複数になり、図はクリアされる', async () => {
  const r = await run([
    'import matplotlib.pyplot as plt',
    'plt.plot([1, 2], label="一回目")',
    'plt.show()',
    'plt.bar(["a"], [7], label="二回目")',
    'plt.title("2枚目")',
    'plt.show()',
  ].join('\n'));
  assert.deepEqual(errs(r), []);
  const cs = charts(r);
  assert.equal(cs.length, 2);
  assert.equal(cs[0].type, 'line');
  assert.deepEqual(cs[0].series, [{ label: '一回目', points: [[0, 1], [1, 2]] }]);
  assert.equal(cs[0].title, null);
  assert.equal(cs[1].type, 'bar');
  assert.equal(cs[1].title, '2枚目');
  assert.deepEqual(cs[1].series, [{ label: '二回目', points: [['a', 7]] }]);
});

test('fix185-py: 系列に未確定値があれば chart を作らず、出力へ誠実な注記を出す', async () => {
  const model = { globals: { n: { kind: 'unknown', source: 'テスト用の未確定値' } } };
  const r = await run('import matplotlib.pyplot as plt\nplt.plot([1, 2], [10, n])\nplt.show()\nprint("done")', model);
  assert.deepEqual(errs(r), []);
  assert.deepEqual(charts(r), []);
  assert.ok(outs(r).some((t) => t.includes('未確定の値が含まれるため、グラフを描画できませんでした')), '未確定の注記が出力にある: ' + JSON.stringify(outs(r)));
  assert.ok(outs(r).includes('done'));
});

test('fix185-py: 未対応の pyplot 関数は黙って成功に見せずエラーになる', async () => {
  const r = await run('import matplotlib.pyplot as plt\nplt.figure()');
  assert.ok(errs(r).some((m) => m.includes('figure')), 'figure の未対応がエラーとして出る: ' + JSON.stringify(errs(r)));
  assert.deepEqual(charts(r), []);
});

test('fix185-py: 未対応のキーワード引数はエラーになる', async () => {
  const r = await run('import matplotlib.pyplot as plt\nplt.plot([1, 2], color="red")');
  assert.ok(errs(r).some((m) => m.includes('color')), 'color の未対応がエラーとして出る: ' + JSON.stringify(errs(r)));
});

test('fix185-py: x と y の長さが違うと ValueError で停止する', async () => {
  const r = await run('import matplotlib.pyplot as plt\nplt.plot([1, 2, 3], [1, 2])\nplt.show()');
  assert.ok(errs(r).some((m) => m.includes('ValueError')), 'ValueError が出る: ' + JSON.stringify(errs(r)));
  assert.deepEqual(charts(r), []);
});

test('fix185-py: 分岐パスごとに chart が分かれる（状態はパスごとに保持）', async () => {
  const model = { globals: { n: { kind: 'unknown', source: 'テスト用の未確定値' } } };
  const r = await run([
    'import matplotlib.pyplot as plt',
    'if n > 0:',
    '    plt.plot([1], [100])',
    'else:',
    '    plt.plot([1], [200])',
    'plt.show()',
  ].join('\n'), model);
  assert.ok(r.paths.length >= 2, 'パスが2つ以上ある: ' + r.paths.length);
  const seen = r.paths.map((p) => (p.charts || []).map((c) => c.series[0].points[0][1]));
  assert.ok(seen.some((v) => v.length === 1 && v[0] === 100), '100 の chart を持つパスがある: ' + JSON.stringify(seen));
  assert.ok(seen.some((v) => v.length === 1 && v[0] === 200), '200 の chart を持つパスがある: ' + JSON.stringify(seen));
});

test('fix185-py: テンプレート tpl-adv-pyplot が chart を1件作り、期待出力と一致する', async () => {
  const { templatesAdvanced } = await import('../js/types/python/templates-advanced.js');
  const tpl = templatesAdvanced.find((t) => t.id === 'tpl-adv-pyplot');
  assert.ok(tpl, 'tpl-adv-pyplot がある');
  const r = await run(tpl.code);
  assert.deepEqual(errs(r), []);
  assert.equal(charts(r).length, 1);
  assert.equal(charts(r)[0].title, '測定結果');
  assert.deepEqual(outs(r), ['最大: 8']);
});
