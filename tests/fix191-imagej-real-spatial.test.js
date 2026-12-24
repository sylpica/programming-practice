// 修正バッチ191 ENG2（エンジン空間系）: ImageJ 実画像（data）の空間フィルタ・
// 二値形態素・幾何・ビット変換・RGB・Duplicate・Analyze Particles・未対応停止のテスト。
// 期待値は既知パターンから手計算／式で導いたもの。実装の出力を写した期待値は入れない。
import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { applyAdvancedEngine } from '../js/types/imagej/advanced-engine.js';
import { simRunProgram } from '../js/types/imagej/engine.js';

const d = getDefinition('imagej');
applyAdvancedEngine(d);

const mk = (data, w, h, extra) => {
  const m = structuredClone(d.model.defaults);
  m.images = [Object.assign({ title: 'real.tif', w, h, bit: 8, channels: 1, slices: 1, frames: 1, slice: 1, buckets: null, thr: null, pix: {}, spatial: false, kind: 'グレースケール', data: data.slice() }, extra || {})];
  return m;
};
const mask = (data, w, h) => mk(data, w, h, { kind: '2値（マスク）' });
const noDataModel = () => {
  const m = structuredClone(d.model.defaults);
  m.images = [{ title: 'model.tif', w: 4, h: 3, bit: 8, channels: 1, slices: 1, frames: 1, slice: 1, buckets: [[0, 255, 100]], thr: null, pix: { '0,0': 42 }, spatial: false, kind: 'グレースケール' }];
  return m;
};
const direct = (code, model) => simRunProgram(code, null, model);
const dataOf = (r, i) => r.modelState.images[i || 0].data;
const errs = (r) => (r.diags || []).filter((x) => x.sev === 'err');

/* ---------- 空間フィルタ ---------- */

test('Gaussian Blur leaves a uniform image unchanged', () => {
  const r = direct('run("Gaussian Blur", "sigma=2");', mk(new Array(25).fill(100), 5, 5));
  assert.deepEqual(dataOf(r), new Array(25).fill(100));
});

test('Gaussian Blur spreads an impulse and lowers its centre (separable formula)', () => {
  const src = new Array(25).fill(0); src[12] = 255;
  const r = direct('run("Gaussian Blur", "sigma=1");', mk(src, 5, 5));
  const out = dataOf(r);
  // 式からの導出: sigma=1、半径 ceil(3)=3 の可分カーネル w_k=exp(-k^2/2)、
  // W = sum_{k=-3..3} w_k で正規化。中心画素は水平・垂直の両パスで w_0/W を受ける。
  const wk = (k) => Math.exp(-(k * k) / 2);
  let W = 0; for (let k = -3; k <= 3; k++) W += wk(k);
  const centre = Math.round(255 * (wk(0) / W) * (wk(0) / W));
  assert.equal(out[12], centre);
  assert.ok(out[12] < 255, 'centre must drop');
  assert.ok(out[11] > 0 && out[13] > 0 && out[7] > 0 && out[17] > 0, 'impulse spreads to neighbours');
  const sum = out.reduce((a, b) => a + b, 0);
  assert.ok(sum > 230 && sum <= 255, 'total is approximately preserved, got ' + sum);
});

test('Mean radius=1 matches hand computation on 1..9', () => {
  // 近傍平均（端は範囲内のみ）: 角 (1+2+4+5)/4=3、辺中央 21/6=3.5->4 / 27/6=4.5->5 等、中心 45/9=5
  const r = direct('run("Mean", "radius=1");', mk([1, 2, 3, 4, 5, 6, 7, 8, 9], 3, 3));
  assert.deepEqual(dataOf(r), [3, 4, 4, 5, 5, 6, 6, 7, 7]);
});

test('Median radius=1 matches hand computation on 1..9', () => {
  // 角 [1,2,4,5] の中央値 (2+4)/2=3、辺 [1..6] は (3+4)/2=3.5->4、中心は 5
  const r = direct('run("Median", "radius=1");', mk([1, 2, 3, 4, 5, 6, 7, 8, 9], 3, 3));
  assert.deepEqual(dataOf(r), [3, 4, 4, 5, 5, 6, 6, 7, 7]);
});

test('Median and Despeckle remove a single outlier pixel', () => {
  const src = new Array(9).fill(10); src[4] = 250;
  const r1 = direct('run("Median", "radius=1");', mk(src, 3, 3));
  assert.deepEqual(dataOf(r1), new Array(9).fill(10));
  const r2 = direct('run("Despeckle");', mk(src, 3, 3));
  assert.deepEqual(dataOf(r2), new Array(9).fill(10));
});

test('Sharpen leaves flat areas unchanged and enhances a step edge', () => {
  const flat = direct('run("Sharpen");', mk(new Array(25).fill(50), 5, 5));
  assert.deepEqual(dataOf(flat), new Array(25).fill(50));
  // 行は [0,0,100,100,100]。x=2 の画素: 隣接8画素の和は 200+100+200=500 なので
  // (-500 + 12*100)/4 = 175。x=3 以右は平坦で 100。
  const row = [0, 0, 100, 100, 100];
  const src = [].concat(row, row, row, row, row);
  const r = direct('run("Sharpen");', mk(src, 5, 5));
  const erow = [0, 0, 175, 100, 100];
  assert.deepEqual(dataOf(r), [].concat(erow, erow, erow, erow, erow));
});

test('Find Edges is 0 on flat areas and marks a step edge (Sobel magnitude)', () => {
  const flat = direct('run("Find Edges");', mk(new Array(25).fill(70), 5, 5));
  assert.deepEqual(dataOf(flat), new Array(25).fill(0));
  // 段差 [0,0,100,100,100]: x=1 と x=2 で |gx| = 4*100 = 400 -> 255 にクランプ、それ以外は 0
  const row = [0, 0, 100, 100, 100];
  const src = [].concat(row, row, row, row, row);
  const r = direct('run("Find Edges");', mk(src, 5, 5));
  const erow = [0, 255, 255, 0, 0];
  assert.deepEqual(dataOf(r), [].concat(erow, erow, erow, erow, erow));
});

test('Remove Outliers replaces only the bright outlier with the neighbourhood median', () => {
  const src = new Array(25).fill(50); src[12] = 250;
  const r = direct('run("Remove Outliers", "radius=1 threshold=50 which=bright");', mk(src, 5, 5));
  assert.deepEqual(dataOf(r), new Array(25).fill(50));
});

test('Unsharp Mask leaves a uniform image unchanged', () => {
  const r = direct('run("Unsharp Mask", "radius=2 weight=0.6");', mk(new Array(25).fill(80), 5, 5));
  assert.deepEqual(dataOf(r), new Array(25).fill(80));
});

test('Convolve with an identity kernel in text1 leaves data unchanged; without kernel it stops by name', () => {
  const src = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const r = direct('run("Convolve", "text1=[0 0 0 0 1 0 0 0 0]");', mk(src, 3, 3));
  assert.deepEqual(dataOf(r), src);
  const r2 = direct('run("Convolve");', mk(src, 3, 3));
  assert.ok(errs(r2).some((e) => e.text.includes('未対応') && e.text.includes('Convolve')), JSON.stringify(r2.diags));
  assert.equal(r2.halted, true);
});

test('spatial filter composes with Invert (uniform -> blur invariant -> inverted)', () => {
  const r = direct('run("Gaussian Blur", "sigma=2"); run("Invert");', mk(new Array(25).fill(100), 5, 5));
  assert.deepEqual(dataOf(r), new Array(25).fill(155));
});

/* ---------- 二値形態素 ---------- */

test('Erode keeps only the centre of a 3x3 block', () => {
  const src = new Array(25).fill(0);
  [6, 7, 8, 11, 12, 13, 16, 17, 18].forEach((i) => { src[i] = 255; });
  const r = direct('run("Erode");', mask(src, 5, 5));
  const exp = new Array(25).fill(0); exp[12] = 255;
  assert.deepEqual(dataOf(r), exp);
});

test('Dilate grows a single pixel into a 3x3 block', () => {
  const src = new Array(25).fill(0); src[12] = 255;
  const r = direct('run("Dilate");', mask(src, 5, 5));
  const exp = new Array(25).fill(0);
  [6, 7, 8, 11, 12, 13, 16, 17, 18].forEach((i) => { exp[i] = 255; });
  assert.deepEqual(dataOf(r), exp);
});

test('Fill Holes fills an enclosed hole but not the outside background', () => {
  const src = new Array(25).fill(0);
  [6, 7, 8, 11, 13, 16, 17, 18].forEach((i) => { src[i] = 255; }); // ring, centre (12) is a hole
  const r = direct('run("Fill Holes");', mask(src, 5, 5));
  const exp = src.slice(); exp[12] = 255;
  assert.deepEqual(dataOf(r), exp);
});

test('Outline keeps only block pixels that touch the background', () => {
  const src = new Array(25).fill(0);
  [6, 7, 8, 11, 12, 13, 16, 17, 18].forEach((i) => { src[i] = 255; });
  const r = direct('run("Outline");', mask(src, 5, 5));
  const exp = src.slice(); exp[12] = 0;
  assert.deepEqual(dataOf(r), exp);
});

/* ---------- 幾何 ---------- */

test('Flip Horizontally / Vertically mirror the data exactly', () => {
  const src = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(dataOf(direct('run("Flip Horizontally");', mk(src, 3, 2))), [3, 2, 1, 6, 5, 4]);
  assert.deepEqual(dataOf(direct('run("Flip Vertically");', mk(src, 3, 2))), [4, 5, 6, 1, 2, 3]);
});

test('Rotate 90 Degrees Right / Left transpose the data exactly', () => {
  const src = [1, 2, 3, 4, 5, 6]; // 3x2 rows [1,2,3] [4,5,6]
  const rr = direct('run("Rotate 90 Degrees Right");', mk(src, 3, 2));
  assert.deepEqual(dataOf(rr), [4, 1, 5, 2, 6, 3]);
  assert.equal(rr.modelState.images[0].w, 2);
  assert.equal(rr.modelState.images[0].h, 3);
  const rl = direct('run("Rotate 90 Degrees Left");', mk(src, 3, 2));
  assert.deepEqual(dataOf(rl), [3, 6, 2, 5, 1, 4]);
});

test('Crop cuts the data to the ROI and updates w/h', () => {
  const DATA = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]; // 4x3
  const r = direct('makeRectangle(1, 0, 2, 2); run("Crop");', mk(DATA, 4, 3));
  assert.deepEqual(dataOf(r), [10, 20, 50, 60]);
  assert.equal(r.modelState.images[0].w, 2);
  assert.equal(r.modelState.images[0].h, 2);
});

test('Translate shifts data, clips overflow and fills with 0', () => {
  const r = direct('run("Translate", "x=1 y=1");', mk([1, 2, 3, 4, 5, 6, 7, 8, 9], 3, 3));
  assert.deepEqual(dataOf(r), [0, 0, 0, 0, 1, 2, 0, 4, 5]);
});

test('Scale x=2 doubles dimensions and keeps the four corners (bilinear)', () => {
  const r = direct('run("Scale", "x=2");', mk([0, 100, 200, 255], 2, 2));
  const img = r.modelState.images[0];
  assert.equal(img.w, 4);
  assert.equal(img.h, 4);
  assert.equal(img.data[0], 0);
  assert.equal(img.data[3], 100);
  assert.equal(img.data[12], 200);
  assert.equal(img.data[15], 255);
});

/* ---------- ビット変換・RGB・Duplicate ---------- */

test('16-bit to 8-bit conversion rescales by the real data range', () => {
  // 範囲 0..300、scale = 256/301: 0->0, 100->85 (85.05), 200->170 (170.10), 300->255 (255.15)
  const r = direct('run("8-bit");', mk([0, 100, 200, 300], 4, 1, { bit: 16 }));
  assert.equal(r.modelState.images[0].bit, 8);
  assert.deepEqual(dataOf(r), [0, 85, 170, 255]);
});

test('8-bit to 16-bit keeps values unchanged', () => {
  const r = direct('run("16-bit");', mk([0, 128, 255], 3, 1));
  assert.equal(r.modelState.images[0].bit, 16);
  assert.deepEqual(dataOf(r), [0, 128, 255]);
});

test('RGB Color packs each value v as (v<<16)|(v<<8)|v and sets bit=24', () => {
  const r = direct('run("RGB Color");', mk([10, 20], 2, 1));
  const img = r.modelState.images[0];
  assert.deepEqual(img.data, [(10 << 16) | (10 << 8) | 10, (20 << 16) | (20 << 8) | 20]);
  assert.equal(img.bit, 24);
  assert.equal(img.kind, 'RGB');
  assert.equal(img.buckets, null);
});

test('Duplicate copies data independently', () => {
  const r = direct('run("Duplicate");', mk([1, 2, 3, 4], 2, 2));
  assert.equal(r.modelState.images.length, 2);
  assert.deepEqual(r.modelState.images[1].data, [1, 2, 3, 4]);
  assert.notEqual(r.modelState.images[1].data, r.modelState.images[0].data);
  r.modelState.images[1].data[0] = 999;
  assert.equal(r.modelState.images[0].data[0], 1);
});

/* ---------- Analyze Particles ---------- */

test('Analyze Particles counts two known mask particles with exact areas', () => {
  const src = new Array(25).fill(0);
  [0, 1, 5, 6].forEach((i) => { src[i] = 255; }); // 2x2 blob, area 4
  src[24] = 255; // single pixel, area 1
  const r = direct('run("Analyze Particles");', mask(src, 5, 5));
  assert.equal(r.modelState.results.length, 2);
  assert.deepEqual(r.modelState.results.map((x) => x.Area), [4, 1]);
  assert.deepEqual(r.modelState.results.map((x) => x.Mean), [255, 255]);
  assert.deepEqual(r.modelState.results.map((x) => x.Min), [255, 255]);
  assert.deepEqual(r.modelState.results.map((x) => x.Max), [255, 255]);
});

test('Analyze Particles uses the threshold range and the size= filter', () => {
  const src = [100, 100, 0, 0, 100, 100, 0, 0, 0, 0, 0, 200, 0, 0, 0, 0]; // 4x4
  const r = direct('setThreshold(50, 150); run("Analyze Particles");', mk(src, 4, 4));
  assert.equal(r.modelState.results.length, 1);
  assert.equal(r.modelState.results[0].Area, 4);
  assert.equal(r.modelState.results[0].Mean, 100);
  const src2 = new Array(25).fill(0);
  [0, 1, 5, 6].forEach((i) => { src2[i] = 255; });
  src2[24] = 255;
  const r2 = direct('run("Analyze Particles", "size=2-100");', mask(src2, 5, 5));
  assert.equal(r2.modelState.results.length, 1);
  assert.equal(r2.modelState.results[0].Area, 4);
});

test('Analyze Particles without threshold on grayscale data counts nothing', () => {
  const r = direct('run("Analyze Particles");', mk([10, 20, 30, 40], 2, 2));
  assert.equal(r.modelState.results.length, 0);
});

/* ---------- 未対応の名指し停止（data のみ） ---------- */

test('unsupported commands stop by name on real images but not on model images', () => {
  const bin = new Array(25).fill(0); bin[12] = 255;
  for (const cmd of ['Watershed', 'Subtract Background', 'Skeletonize', 'Distance Map', 'FFT', 'Bandpass Filter', 'Canvas Size', 'Scale Bar', 'Draw', 'Fill', 'Clear', 'Straighten']) {
    const r = direct('run("' + cmd + '");', mask(bin, 5, 5));
    assert.ok(errs(r).some((e) => e.text.includes('未対応') && e.text.includes('実画像') && e.text.includes(cmd)), cmd + ' -> ' + JSON.stringify(r.diags));
    assert.equal(r.halted, true, cmd);
  }
  const rr = direct('run("Rotate", "angle=30");', mask(bin, 5, 5));
  assert.ok(errs(rr).some((e) => e.text.includes('未対応') && e.text.includes('Rotate')));
  // モデル画像では従来どおり停止しない
  for (const cmd of ['Watershed', 'FFT', 'Draw', 'Fill', 'Clear', 'Canvas Size', 'Scale Bar']) {
    const r = direct('run("' + cmd + '");', noDataModel());
    assert.equal(errs(r).length, 0, cmd + ' on model image -> ' + JSON.stringify(r.diags));
  }
  const rm = direct('run("Rotate", "angle=30");', noDataModel());
  assert.equal(errs(rm).length, 0);
});

/* ---------- data 無し画像の従来挙動 ---------- */

test('model image without data keeps legacy spatial behaviour (buckets discarded)', () => {
  const r = direct('run("Gaussian Blur", "sigma=2");', noDataModel());
  assert.equal(r.modelState.images[0].buckets, null);
  assert.equal(r.modelState.images[0].data, undefined);
  const r2 = direct('run("Median", "radius=1");', noDataModel());
  assert.equal(r2.modelState.images[0].buckets, null);
});
