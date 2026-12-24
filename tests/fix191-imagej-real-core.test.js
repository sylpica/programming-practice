// 修正バッチ191 ENG1（エンジン中核）: ImageJ 実画像（data）のテスト。
// 期待値は既知パターン [0,10,...,110]（4x3、行優先）から式で導いたもの。
// 実装の出力を写した期待値は入れない。
import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { applyAdvancedEngine } from '../js/types/imagej/advanced-engine.js';
import { simRunProgram } from '../js/types/imagej/engine.js';

const d = getDefinition('imagej');
applyAdvancedEngine(d);

const DATA = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]; // 4x3
const dataModel = () => {
  const m = structuredClone(d.model.defaults);
  m.images = [{ title: 'real.tif', w: 4, h: 3, bit: 8, channels: 1, slices: 1, frames: 1, slice: 1, buckets: null, thr: null, pix: {}, spatial: false, kind: 'グレースケール', data: DATA.slice() }];
  return m;
};
const noDataModel = () => {
  const m = structuredClone(d.model.defaults);
  m.images = [{ title: 'model.tif', w: 4, h: 3, bit: 8, channels: 1, slices: 1, frames: 1, slice: 1, buckets: [[0, 255, 100]], thr: null, pix: { '0,0': 42 }, spatial: false, kind: 'グレースケール' }];
  return m;
};
const run = async (code, model) => d.simulate(code, model || dataModel());
const first = async (code, model) => {
  const r = await run(code, model);
  assert.equal(r.error, undefined, code + ' -> ' + (r.error && r.error.message));
  assert.equal(r.paths.length, 1, code);
  const p = r.paths[0];
  assert.equal(p.error, undefined, code + ' -> ' + (p.error && p.error.message));
  return p;
};
const outputs = (p) => p.outputs.map((o) => o.text);
const direct = (code, model) => simRunProgram(code, null, model || dataModel());

test('getPixel returns real data values at integer coordinates', async () => {
  const p = await first('print(getPixel(0, 0)); print(getPixel(1, 0)); print(getPixel(3, 2)); print(getPixel(2, 1));');
  assert.deepEqual(outputs(p), ['0', '10', '110', '60']);
});

test('getPixel bilinear-interpolates fractional coordinates', async () => {
  // (0.5,0): (0+10)/2=5 / (1.5,1.5): (50+60+90+100)/4=75 / (3,2.0) integer edge
  const p = await first('print(getPixel(0.5, 0)); print(getPixel(1.5, 1.5)); print(getPixel(0, 0.5));');
  assert.deepEqual(outputs(p), ['5', '75', '20']);
});

test('getPixel returns 0 outside the image even with data', async () => {
  const p = await first('print(getPixel(4, 0)); print(getPixel(-1, 0)); print(getPixel(0, 3)); print(getPixel(0, -1));');
  assert.deepEqual(outputs(p), ['0', '0', '0', '0']);
});

test('setPixel writes through to data and getPixel reads it back', async () => {
  const p = await first('setPixel(2, 1, 200); print(getPixel(2, 1)); print(getPixel(1, 1));');
  assert.deepEqual(outputs(p), ['200', '50']);
  const r = direct('setPixel(2, 1, 200);');
  const img = r.modelState.images[0];
  assert.equal(img.data[1 * 4 + 2], 200);
  assert.equal(img.pix['2,1'], 200);
  assert.equal(img.writtenPix['2,1'], 1);
});

test('setPixel applies the putPixel clamp before writing data (300 -> 255)', async () => {
  const r = direct('setPixel(0, 0, 300);');
  assert.equal(r.modelState.images[0].data[0], 255);
});

test('changeValues applies to every data pixel in range', async () => {
  const r = direct('changeValues(10, 50, 99);');
  assert.deepEqual(r.modelState.images[0].data, [0, 99, 99, 99, 99, 99, 60, 70, 80, 90, 100, 110]);
});

test('run("Invert") transforms every data pixel (255 - v)', async () => {
  const r = direct('run("Invert");');
  assert.deepEqual(r.modelState.images[0].data, DATA.map((v) => 255 - v));
  assert.deepEqual(r.modelState.images[0].mapOps, undefined); // modelState strips mapOps; data path must not need it
  const p = await first('run("Invert"); print(getPixel(0, 0)); print(getPixel(3, 2));');
  assert.deepEqual(outputs(p), ['255', '145']);
});

test('run("Add", "value=5") adds to every data pixel', async () => {
  const r = direct('run("Add", "value=5");');
  assert.deepEqual(r.modelState.images[0].data, DATA.map((v) => v + 5));
});

test('getStatistics computes exact statistics from data', async () => {
  // sum=660, n=12 -> mean 55; min 0; max 110; var=14300/12 -> std 34.52 (2dp)
  const p = await first('getStatistics(area, mean, min, max, std); print(area); print(mean); print(min); print(max); print(std);');
  assert.deepEqual(outputs(p), ['12', '55', '0', '110', '34.52']);
});

test('run("Measure") records exact statistics from data', async () => {
  const r = direct('run("Measure");');
  assert.equal(r.modelState.results.length, 1);
  const row = r.modelState.results[0];
  assert.equal(row.Area, 12);
  assert.equal(row.Mean, 55);
  assert.equal(row.Min, 0);
  assert.equal(row.Max, 110);
});

test('buckets are rebuilt exactly from data on first statistics read', async () => {
  const r = direct('getStatistics(area, mean, min, max, std);');
  const buckets = r.modelState.images[0].buckets;
  assert.equal(buckets.length, 12);
  buckets.forEach((b, i) => {
    assert.equal(b[0], DATA[i]);
    assert.equal(b[1], DATA[i]);
    assert.ok(Math.abs(b[2] - 100 / 12) < 1e-9, 'pct for ' + DATA[i]);
  });
  assert.equal(r.modelState.images[0].dataDirty, false);
});

test('setThreshold + Convert to Mask binarizes every data pixel', async () => {
  const r = direct('setThreshold(50, 100); run("Convert to Mask");');
  assert.deepEqual(r.modelState.images[0].data, [0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 0]);
});

test('simulate does not mutate the caller model data', async () => {
  const m = dataModel();
  await first('run("Invert");', m);
  assert.deepEqual(m.images[0].data, DATA);
});

test('model image without data keeps legacy behaviour (pix only, unknown elsewhere)', async () => {
  const p = await first('print(getPixel(0, 0));', noDataModel());
  assert.deepEqual(outputs(p), ['42']);
  const p2 = await first('print(getPixel(1, 1));', noDataModel());
  assert.deepEqual(outputs(p2), ['（実行時に決まる値）']);
});

test('model image without data: run("Invert") still clears prior pix samples', async () => {
  const p = await first('run("Invert"); print(getPixel(0, 0));', noDataModel());
  assert.deepEqual(outputs(p), ['（実行時に決まる値）']);
});
