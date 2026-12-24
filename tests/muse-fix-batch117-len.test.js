/* 修正バッチ117 len117 レーン（RG-1567 M25変種の是正＋M24 再挑戦）の
 * 回帰テスト。期待値はいずれも実 CPython 3.12.3 の標本世界列挙
 * （x∈{1,2,3}（s={1,2,3} の pop）、u,w∈{1,2,3,5,9}（入力サンプル））を
 * 新規実走して取得したもので、アプリ出力からは作っていない。
 * 列挙の全形（述語対9×変更操作×担体×表面4＝936形）は証拠
 * work/fix117/len117-work/enum-cases.json＋enum-oracle.json にあり、
 * 是正後は全936形がオラクルと完全一致する（報告書 len117-report.md）。
 *
 * 是正機構（いずれも js/types/python/engine.js 内。conditions.js 不変更）：
 * - 基数の分割格子注記 lenParts117／__symLenGen117：要素／キー辺が最大4個の
 *   担体について等値分割ごとの基数を厳密に数え、len 述語の真偽を「分割の
 *   集合」へ帰着させる（__relGen117）。検証は validateRelCons111 が許可
 *   集合の共通部分＋対制約との両立で行う。M24 の三角形キー集合 {x,u,w}
 *   （基数 {1,2,3} の3値）はこの格子で表現でき、バッチ115の2値注記の
 *   障壁は解消した。
 * - 中継集合の変更追跡 __relayEff117（add／update／discard／remove／pop／
 *   clear の効果を要素列＋drop 辺＋個数補正で保持。M25変種の根因だった
 *   「変更前の要素列から作る古い注記」を置き換える）。
 * - 削除成功の立脚制約 regStand117（del／dict.pop／set.remove の成功側で
 *   「削除キーは削除前のキーのいずれかと一致した」を格子制約として登録）。
 * - dictGen117：dict の現在キー列＋削除記録（rec.ents の削除前キー列と
 *   記録種別 __forkRec117）から格子注記を作る受け皿。
 * - boolop 肢の格子注記リスト __relGenList117／選言注記リスト
 *   __relAnyList117（and 成立／or 不成立での一括登録）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const PREW = PRE + "w = int(input())\n";

async function worlds(code, pre) {
  const r = await py.simulate((pre || PREW) + code, structuredClone(py.model.defaults));
  const s = (r.paths || []).map((p) => (p.error ? 'ERR:' + String(p.error.message || p.error).split('：')[0].split(':')[0] : p.outputs.map((o) => o.text).join('\n'))).sort();
  return [...new Set(s)].sort();
}


test('SET-addConc-A-22: SET/addConc/A 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 2 else 0)\nt.add(9)\nprint(a + (1 if len(t) == 2 else 0))"), ["1", "2"]);
});

test('SET-addConc-A-11: SET/addConc/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.add(9)\nprint(a + (1 if len(t) == 1 else 0))"), ["0", "1"]);
});

test('SET-addConc-A-23: SET/addConc/A 述語対=(2,3)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 2 else 0)\nt.add(9)\nprint(a + (1 if len(t) == 3 else 0))"), ["0", "1", "2"]);
});

test('SET-addConc-A-33: SET/addConc/A 述語対=(3,3)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 3 else 0)\nt.add(9)\nprint(a + (1 if len(t) == 3 else 0))"), ["0", "1"]);
});

test('SET-addConc-B-22: SET/addConc/B 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.add(9)\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 2 else 0))"), ["0", "2"]);
});

test('SET-addConc-B-33: SET/addConc/B 述語対=(3,3)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.add(9)\nprint((1 if len(t) == 3 else 0) + (1 if len(t) == 3 else 0))"), ["0", "2"]);
});

test('SET-addConc-C-23: SET/addConc/C 述語対=(2,3)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.add(9)\nprint(1 if (len(t) == 2 and len(t) == 3) else 0)"), ["0"]);
});

test('SET-addConc-D-23: SET/addConc/D 述語対=(2,3)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.add(9)\nprint(1 if (len(t) == 2 or len(t) == 3) else 0)"), ["1"]);
});

test('SET-addAtom-A-12: SET/addAtom/A 述語対=(1,2)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.add(w)\nprint(a + (1 if len(t) == 2 else 0))"), ["0", "1", "2"]);
});

test('SET-addAtom-B-22: SET/addAtom/B 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.add(w)\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 2 else 0))"), ["0", "2"]);
});

test('SET-updateConc-A-22: SET/updateConc/A 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 2 else 0)\nt.update({9})\nprint(a + (1 if len(t) == 2 else 0))"), ["1", "2"]);
});

test('SET-updateAtom-B-22: SET/updateAtom/B 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.update({w})\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 2 else 0))"), ["0", "2"]);
});

test('SET-discardConc-A-12: SET/discardConc/A 述語対=(1,2)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.discard(9)\nprint(a + (1 if len(t) == 2 else 0))"), ["0", "1"]);
});

test('SET-discardAtom-A-11: SET/discardAtom/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.discard(u)\nprint(a + (1 if len(t) == 1 else 0))"), ["1"]);
});

test('SET-removeConc-A-11: SET/removeConc/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.remove(9)\nprint(a + (1 if len(t) == 1 else 0))"), ["1", "ERR:KeyError"]);
});

test('SET-removeAtom-A-11: SET/removeAtom/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.remove(x)\nprint(a + (1 if len(t) == 1 else 0))"), ["1"]);
});

test('SET-removeAtom-B-11: SET/removeAtom/B 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.remove(x)\nprint((1 if len(t) == 1 else 0) + (1 if len(t) == 1 else 0))"), ["0", "2"]);
});

test('SET-pop-A-11: SET/pop/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.pop()\nprint(a + (1 if len(t) == 1 else 0))"), ["1"]);
});

test('SET-pop-B-11: SET/pop/B 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.pop()\nprint((1 if len(t) == 1 else 0) + (1 if len(t) == 1 else 0))"), ["0", "2"]);
});

test('DICT-setAtom-A-22: DICT/setAtom/A 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 2 else 0)\nd[w] = 3\nprint(a + (1 if len(d) == 2 else 0))"), ["0", "1", "2"]);
});

test('DICT-setAtom-A-12: DICT/setAtom/A 述語対=(1,2)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd[w] = 3\nprint(a + (1 if len(d) == 2 else 0))"), ["0", "1", "2"]);
});

test('DICT-setAtom-B-22: DICT/setAtom/B 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\nd[w] = 3\nprint((1 if len(d) == 2 else 0) + (1 if len(d) == 2 else 0))"), ["0", "2"]);
});

test('DICT-setAtom-C-11: DICT/setAtom/C 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\nd[w] = 3\nprint(1 if (len(d) == 1 and len(d) == 1) else 0)"), ["0", "1"]);
});

test('DICT-updateAtom-A-22: DICT/updateAtom/A 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 2 else 0)\nd.update({w: 9})\nprint(a + (1 if len(d) == 2 else 0))"), ["0", "1", "2"]);
});

test('DICT-setConc-C-23: DICT/setConc/C 述語対=(2,3)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\nd[9] = 3\nprint(1 if (len(d) == 2 and len(d) == 3) else 0)"), ["0"]);
});

test('DICT-updateConc-D-32: DICT/updateConc/D 述語対=(3,2)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\nd.update({9: 9})\nprint(1 if (len(d) == 3 or len(d) == 2) else 0)"), ["1"]);
});

test('DICT-delConc-A-11: DICT/delConc/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\ndel d[9]\nprint(a + (1 if len(d) == 1 else 0))"), ["1", "ERR:KeyError"]);
});

test('DICT-delConc-A-13: DICT/delConc/A 述語対=(1,3)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\ndel d[9]\nprint(a + (1 if len(d) == 3 else 0))"), ["0", "ERR:KeyError"]);
});

test('DICT-delConc-C-11: DICT/delConc/C 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\ndel d[9]\nprint(1 if (len(d) == 1 and len(d) == 1) else 0)"), ["1", "ERR:KeyError"]);
});

test('DICT-delConc-D-23: DICT/delConc/D 述語対=(2,3)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\ndel d[9]\nprint(1 if (len(d) == 2 or len(d) == 3) else 0)"), ["0", "ERR:KeyError"]);
});

test('DICT-popConc-A-11: DICT/popConc/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd.pop(9)\nprint(a + (1 if len(d) == 1 else 0))"), ["1", "ERR:KeyError"]);
});

test('DICT-popConc-D-22: DICT/popConc/D 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\nd.pop(9)\nprint(1 if (len(d) == 2 or len(d) == 2) else 0)"), ["0", "ERR:KeyError"]);
});

test('DICT-delAtom-A-21: DICT/delAtom/A 述語対=(2,1)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 2 else 0)\ndel d[x]\nprint(a + (1 if len(d) == 1 else 0))"), ["0", "2"]);
});

test('DICT-delAtom-B-11: DICT/delAtom/B 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\ndel d[x]\nprint((1 if len(d) == 1 else 0) + (1 if len(d) == 1 else 0))"), ["0", "2"]);
});

test('DICT-popAtom-A-11: DICT/popAtom/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd.pop(x)\nprint(a + (1 if len(d) == 1 else 0))"), ["1"]);
});

test('DICT-popAtom-A-21: DICT/popAtom/A 述語対=(2,1)', async () => {
  assert.deepEqual(await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 2 else 0)\nd.pop(x)\nprint(a + (1 if len(d) == 1 else 0))"), ["0", "2"]);
});

test('LIT-none-A-11: LIT/none/A 述語対=(1,1)', async () => {
  assert.deepEqual(await worlds("a = (1 if len({x, u}) == 1 else 0)\nprint(a + (1 if len({x, u}) == 1 else 0))"), ["0", "2"]);
});

test('LIT-none-B-22: LIT/none/B 述語対=(2,2)', async () => {
  assert.deepEqual(await worlds("print((1 if len({x, u}) == 2 else 0) + (1 if len({x, u}) == 2 else 0))"), ["0", "2"]);
});
