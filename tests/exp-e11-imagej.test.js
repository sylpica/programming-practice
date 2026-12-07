// 拡張ブロック E11（EXP-E11）: ImageJ 対応化4件のテスト。
// 対象: toolID、IJ.getToolName、String.copy、String.paste。
// 一次情報は公式 Built-in Macro Functions（functions.html、2025-02-15）と
// 本体ソース Functions.java／Tools.java。ツール名⇔ID の対応は
// Functions.java の setTool 文字列分岐と functions.html の記述から確定した
// 範囲だけを固定する（Toolbar.java は入手できなかったため、ID から名前を
// 一意に決められないスロット 1／4／10／15〜21 は未確定値のままにする）。
// 実 ImageJ での照合はしていない（報告書 EXP-E11-REST.md に明記）。
// CONV-R1 是正: Toolbar.java（ij/gui/Toolbar.java の getName）を入手し、
// "elliptical" で切り替えた場合の返却名は "ellipse" が正本と確定した
// ため、下の往復ピンを 'elliptical' → 'ellipse' に是正した（期待値の
// 誤りを一次情報で直したもので、アサーションの弱体化ではない）。
// あわせて、名前指定で確定したバリアントは後続の ID 指定でも返る
// （tests/conv-r1-vba-imagej.test.js に回帰テストを追加）。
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
  assert.ok(!p.error, code + ' -> ' + (p.error && p.error.message));
  return p;
};
const outputs = (p) => p.outputs.map((o) => o.text);
const UNK = '（実行時に決まる値）';

test('E11-IJ: setTool(名前) → toolID と IJ.getToolName が往復する', async () => {
  const cases = [
    ['rectangle', '0', 'rectangle'],
    ['roundrect', '0', 'roundrect'],
    ['elliptical', '1', 'ellipse'],
    ['brush', '1', 'brush'],
    ['polygon', '2', 'polygon'],
    ['freehand', '3', 'freehand'],
    ['line', '4', 'line'],
    ['arrow', '4', 'arrow'],
    ['polyline', '5', 'polyline'],
    ['freeline', '6', 'freeline'],
    ['point', '7', 'point'],
    ['multipoint', '7', 'multipoint'],
    ['wand', '8', 'wand'],
    ['text', '9', 'text'],
    ['zoom', '11', 'zoom'],
    ['hand', '12', 'hand'],
    ['dropper', '13', 'dropper'],
    ['angle', '14', 'angle'],
  ];
  for (const [name, id, back] of cases) {
    const p = await first(`setTool("${name}"); print(toolID); print(IJ.getToolName());`);
    assert.deepEqual(outputs(p), [id, back], name);
  }
});

test('E11-IJ: setTool は大文字小文字を区別しない', async () => {
  const p = await first('setTool("WAND"); print(toolID); print(IJ.getToolName());');
  assert.deepEqual(outputs(p), ['8', 'wand']);
});

test('E11-IJ: setTool(番号) → toolID はその番号、一意な名前は返る', async () => {
  const p = await first('setTool(8); print(toolID); print(IJ.getToolName());');
  assert.deepEqual(outputs(p), ['8', 'wand']);
  const p2 = await first('setTool(0); print(toolID); print(IJ.getToolName());');
  assert.deepEqual(outputs(p2), ['0', 'rectangle']);
});

test('E11-IJ: ID 1／4 は名前が一意に決まらないため未確定値', async () => {
  const p = await first('setTool(1); print(toolID); print(IJ.getToolName());');
  assert.deepEqual(outputs(p), ['1', UNK]);
  const p2 = await first('setTool(4); print(toolID); print(IJ.getToolName());');
  assert.deepEqual(outputs(p2), ['4', UNK]);
});

test('E11-IJ: ツール未選択では toolID／IJ.getToolName とも未確定値', async () => {
  const p = await first('print(toolID); print(IJ.getToolName());');
  assert.deepEqual(outputs(p), [UNK, UNK]);
});

test('E11-IJ: 認識できないツール名はエラーで止まる', async () => {
  const r = await run('setTool("nosuchtool");');
  const p = r.paths[0];
  assert.ok(p.error, 'エラーになるはず');
  assert.ok(p.error.message.includes('Unrecognized tool name'), p.error.message);
});

test('E11-IJ: String.copy → String.paste() の往復', async () => {
  const p = await first('String.copy("abc"); s = String.paste(); print(s);');
  assert.deepEqual(outputs(p), ['abc']);
  const p2 = await first('String.copy("x"); String.copy("yz"); s = String.paste(); print(s);');
  assert.deepEqual(outputs(p2), ['yz']);
});

test('E11-IJ: コピー前の String.paste() は未確定値（実クリップボードは環境状態）', async () => {
  const p = await first('s = String.paste(); print(s);');
  assert.deepEqual(outputs(p), [UNK]);
});

test('E11-IJ: String.copyResults は選択状態依存のため未対応のまま停止する', async () => {
  const r = await run('String.copyResults();');
  assert.equal(r.paths.length, 1);
  const p = r.paths[0];
  const tail = p.trace.map((t) => t.text).join('\n');
  assert.ok(tail.includes('ここで止まります：未対応：String.copyResults'), tail);
});
