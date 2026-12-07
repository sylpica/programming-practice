// EXP2-X6（ImageJ）: 未検証4件の決着に対する回帰テスト。
// 一次情報: 公式リポジトリ imagej/ImageJ の各ファイル
//   - IJ.getFullVersion: ij/IJ.java の getFullVersion() と、タグ v1.54p の
//     ij/ImageJ.java（VERSION="1.54p"、BUILD=""）→ "1.54p99" に確定。
//   - Fit.plot: ij/plugin/frame/Fitter.java（plot は getPlot(100) を表示）と
//     ij/measure/CurveFitter.java の getPlot(100) の構築手順どおりに再現。
//   - getImageInfo: ij/plugin/ImageInfo.java で手順は確定したが、本文に
//     実行環境・GUI 状態の値が混入するため未検証のまま（理由を具体化）。
//   - Overlay.xor: ij/gui/Roi.java の Roi.xor は java.awt.geom.Area の
//     exclusiveOr で決まるため未検証のまま（理由を具体化）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { applyAdvancedEngine } from '../js/types/imagej/advanced-engine.js';

const d = getDefinition('imagej');
applyAdvancedEngine(d);
const run = async (code, model) => d.simulate(code, model || structuredClone(d.model.defaults));
const first = async (code, model) => {
  const r = await run(code, model);
  assert.equal(r.error, undefined, code + ' -> ' + (r.error && r.error.message));
  assert.equal(r.paths.length, 1, code);
  const p = r.paths[0];
  assert.equal(p.error, undefined, code + ' -> ' + (p.error && p.error.message));
  return p;
};
const stopped = async (code, name, kind, model) => {
  const r = await run(code, model);
  assert.equal(r.paths.length, 1, code);
  const p = r.paths[0];
  const tail = p.trace.map((t) => t.text).join('\n');
  assert.ok(
    tail.includes('ここで止まります：' + kind + '：' + name),
    code + ' -> expected stop ' + kind + '：' + name + '\ntrace:\n' + tail,
  );
  return p;
};
const outputs = (p) => p.outputs.map((o) => o.text);
const traceText = (p) => p.trace.map((t) => t.text).join('\n');

test('X6-IJ1: IJ.getFullVersion は "1.54p99" を返す（v1.54p の BUILD は空→99）', async () => {
  const p = await first('v = IJ.getFullVersion(); print(v); print(IJ.getFullVersion());');
  assert.deepEqual(outputs(p), ['1.54p99', '1.54p99']);
});

test('X6-IJ2: Fit.plot（Straight Line）は getPlot(100) の曲線列を表示し、getValues で読める', async () => {
  const p = await first(
    'xs = newArray(0, 1, 2); ys = newArray(1, 3, 5); Fit.doFit("Straight Line", xs, ys); Fit.plot();' +
    'xa = newArray(0); ya = newArray(0); Plot.getValues(xa, ya); print(xa.length + "," + xa[0] + "," + ya[0] + "," + ya[99]);');
  /* 曲線は x 範囲 [0,2] を 100 点サンプリングした float 点列。y=1+2x は
     完全な当てはめなので両端はデータ端と一致する */
  assert.deepEqual(outputs(p), ['100,0,1,5']);
});

test('X6-IJ3: Fit.plot の軸範囲は getPlot の拡張規則どおり（getLimits で読み戻し）', async () => {
  const p = await first(
    'xs = newArray(0, 1, 2); ys = newArray(1, 3, 5); Fit.doFit("Straight Line", xs, ys); Fit.plot();' +
    'x0 = 0; x1 = 0; y0 = 0; y1 = 0; Plot.getLimits(x0, x1, y0, y1); print(x0 + "," + x1 + "," + y0 + "," + y1);');
  /* データ範囲 x[0,2]・y[1,5]、曲線範囲も [1,5] なので拡張は起きない */
  assert.deepEqual(outputs(p), ['0,2,1,5']);
});

test('X6-IJ4: Fit.plot（2次多項式）の曲線は float サンプリング点で f を評価したもの', async () => {
  const p = await first(
    'xs = newArray(0, 1, 2, 3); ys = newArray(1, 2, 5, 10); Fit.doFit("2nd Degree Polynomial", xs, ys); Fit.plot();' +
    'xa = newArray(0); ya = newArray(0); Plot.getValues(xa, ya); print(ya[0] + "," + ya[33] + "," + ya[99]);');
  /* y = 1 + x^2（完全な当てはめ）。px[33] は 33*(3/99) の float 化で 1、
     px[99] は 3 に float 化されるため py は 1, 2, 10 になる */
  assert.deepEqual(outputs(p), ['1,2,10']);
});

test('X6-IJ5: データ点数が 100 を超えるとサンプリング点数はデータ点数になる（上限1000）', async () => {
  /* ループで組み立てるとシミュレータのループ説明上限（100回）に当たるため、
     配列リテラルを生成して渡す */
  const xs = Array.from({ length: 150 }, (_, i) => i).join(', ');
  const ys = Array.from({ length: 150 }, (_, i) => 2 * i + 1).join(', ');
  const p = await first(
    'xs = newArray(' + xs + '); ys = newArray(' + ys + ');' +
    'Fit.doFit("Straight Line", xs, ys); Fit.plot();' +
    'xa = newArray(0); ya = newArray(0); Plot.getValues(xa, ya); print(xa.length + "," + ya[149]);');
  assert.deepEqual(outputs(p), ['150,299']);
});

test('X6-IJ6: Fit.plot はラベル付き結果表にも2列（fit／data）として現れる', async () => {
  const p = await first(
    'xs = newArray(0, 1, 2); ys = newArray(1, 3, 5); Fit.doFit("Straight Line", xs, ys); Fit.plot();' +
    'Plot.showValuesWithLabels(); print(Table.headings());');
  const heads = outputs(p)[0];
  assert.ok(heads.includes('fit'), heads);
  assert.ok(heads.includes('data'), heads);
});

test('X6-IJ7: getImageInfo は未検証のまま（理由は ImageInfo.java 由来の環境依存要素を具体化）', async () => {
  const p = await stopped('x = getImageInfo();', 'getImageInfo', '未検証');
  assert.ok(traceText(p).includes('ImageInfo.java'), traceText(p));
  assert.ok(traceText(p).includes('画面位置'), traceText(p));
});

test('X6-IJ8: Overlay.xor は未検証のまま（理由は java.awt.geom.Area の幾何演算を具体化）', async () => {
  const p = await stopped('Overlay.xor(newArray(0));', 'Overlay.xor', '未検証');
  assert.ok(traceText(p).includes('java.awt.geom.Area'), traceText(p));
  assert.ok(traceText(p).includes('ShapeRoi'), traceText(p));
});
