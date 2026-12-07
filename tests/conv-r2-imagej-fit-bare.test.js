import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { applyAdvancedEngine } from '../js/types/imagej/advanced-engine.js';
import { referenceAdvanced as IMAGEJ_REFERENCE_ADVANCED } from '../js/types/imagej/reference-advanced.js';

// CONV-R2-VBAIJ: RG-708（Fit.doFit の NaN 乖離）と、ドットつき bare
// 呼び出しの素通り（List.setMeasurements 等）に対する回帰テスト。
// 期待値は一次情報（公式ソース v1.54p の ij/measure/CurveFitter.java
// コンストラクタと ij/macro/Functions.java、公式マクロ関数リファレンス）
// から導いた。詳細は docs/audit/CONV-R2-VBAIJ.md。
const d = getDefinition('imagej');
applyAdvancedEngine(d);
const run = async (code) => d.simulate(code, structuredClone(d.model.defaults));
const first = async (code) => {
  const r = await run(code);
  assert.equal(r.error, undefined, code + ' -> ' + (r.error && r.error.message));
  assert.equal(r.paths.length, 1, code);
  assert.ok(!r.paths[0].error, code + ' -> ' + (r.paths[0].error && r.paths[0].error.message));
  return r.paths[0];
};
const outs = async (code) => (await first(code)).outputs.map((o) => o.text);
const stopped = async (code, name) => {
  const r = await run(code);
  assert.equal(r.paths.length, 1, code);
  const tail = r.paths[0].trace.map((t) => t.text).join('\n');
  assert.ok(
    tail.includes('ここで止まります：未対応：' + name),
    code + ' -> expected stop 未対応：' + name + '\ntrace:\n' + tail,
  );
};

const NAN_SETUP = 'nan = 0/0;\nxs = newArray(0, 1, 2, 3);\n';

test('CONV-R2 RG-708: doFit は NaN ペアを除去してから直線回帰する', async () => {
  // 除去後の点 (0,1) (2,5) (3,7) は直線 y=2x+1 上にあり、NaN の無い対照と一致する
  const withNan = await outs(NAN_SETUP +
    'ys = newArray(1, nan, 5, 7);\nFit.doFit("Straight Line", xs, ys);\n' +
    'print(Fit.p(0));\nprint(Fit.p(1));\nprint(Fit.rSquared());');
  const control = await outs('xs = newArray(0, 2, 3);\nys = newArray(1, 5, 7);\n' +
    'Fit.doFit("Straight Line", xs, ys);\nprint(Fit.p(0));\nprint(Fit.p(1));\nprint(Fit.rSquared());');
  assert.deepEqual(withNan, ['1', '2', '1']);
  assert.deepEqual(withNan, control);
});

test('CONV-R2 RG-708: x 側の NaN もペアごと除去される', async () => {
  const o = await outs(NAN_SETUP +
    'xs2 = newArray(0, nan, 2, 3);\nys = newArray(1, 99, 5, 7);\n' +
    'Fit.doFit("Straight Line", xs2, ys);\nprint(Fit.p(0));\nprint(Fit.p(1));');
  assert.deepEqual(o, ['1', '2']);
});

test('CONV-R2 RG-708: 多項式・加重フィットでも NaN ペアは除去される', async () => {
  const poly = await outs(NAN_SETUP +
    'ys = newArray(1, nan, 7, 13);\nFit.doFit("2nd Degree Polynomial", xs, ys);\n' +
    'print(Fit.p(0));\nprint(Fit.p(1));\nprint(Fit.p(2));');
  assert.deepEqual(poly, ['1', '1', '1']); // 除去後の (0,1) (2,7) (3,13) は y=x^2+x+1
  const weighted = await outs(NAN_SETUP +
    'ys = newArray(1, nan, 5, 7);\nws = newArray(1, 1, 1, 1);\n' +
    'Fit.doWeightedFit("Straight Line", xs, ys, ws);\nprint(Fit.p(0));\nprint(Fit.p(1));');
  assert.deepEqual(weighted, ['1', '2']);
});

test('CONV-R2 bare: 未対応のドットつき関数は括弧なしでも名前を挙げて止まる', async () => {
  await stopped('List.setMeasurements;', 'List.setMeasurements');
  await stopped('List.setCommands;', 'List.setCommands');
  await stopped('x = List.setMeasurements;', 'List.setMeasurements');
  // カタログ自身の使用例（bare 形）が黙って通らないこと
  await stopped('List.setMeasurements;\nv = List.getValue("Mean");', 'List.setMeasurements');
});

test('CONV-R2 bare: 対応しているドットつき関数は括弧なしでも実行される', async () => {
  const cleared = await outs('List.set("a", 1);\nList.clear;\nprint("[" + List.get("a") + "]");');
  assert.deepEqual(cleared, ['[]']);
  const buf = await outs('String.append("hi");\nprint(String.buffer);');
  assert.deepEqual(buf, ['hi']);
  const reset = await outs('String.append("hi");\nString.resetBuffer;\nprint("[" + String.buffer + "]");');
  assert.deepEqual(reset, ['[]']);
});

test('CONV-R2 bare: 高度レジストリのドットつきアクセサも括弧なしで値が返る', async () => {
  // カタログ自身が bare 形で教える使用例（Image.width、List.size）が
  // 「（実行時に決まる値）」ではなく実値を返すこと
  assert.deepEqual(await outs('w = Image.width;\nprint(w);'), ['512']);
  assert.deepEqual(await outs('List.set("a", 1);\nn = List.size;\nprint(n);'), ['1']);
  // 実 ImageJ の公式リファレンスが括弧なしで載せる Fit アクセサ
  const fit = 'xs = newArray(0, 2, 3);\nys = newArray(1, 5, 7);\nFit.doFit("Straight Line", xs, ys);\n';
  assert.deepEqual(await outs(fit + 'print(Fit.rSquared);'), ['1']);
  assert.deepEqual(await outs(fit + 'print(Fit.nParams);'), ['2']);
  // 未対応の高度名も bare 形で名指し停止する（括弧付きと一致）
  await stopped('Plot.appendToStack;', 'Plot.appendToStack');
});

test('CONV-R2 bare: File.separator は定義済み変数として従来どおり値を返す', async () => {
  assert.deepEqual(await outs('print(File.separator);'), ['/']);
  assert.deepEqual(await outs('sep = File.separator;\nprint(sep);'), ['/']);
});

test('CONV-R2: doCommand の使用例はモデルで実行できるコマンドになっている', async () => {
  const item = IMAGEJ_REFERENCE_ADVANCED.find((r) => r.name === 'doCommand');
  assert.ok(item, 'doCommand');
  // 旧例 doCommand("Start Animation") は run() モデル未実装のコマンドで停止していた
  assert.deepEqual(await outs(item.example + '\nprint("ok");'), ['ok']);
});
