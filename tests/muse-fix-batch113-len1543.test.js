/* 修正バッチ113 len1543 レーン（RG-1543／残余 len 相関サブ形5形）の
 * 回帰テスト。期待値はいずれも実 CPython 3.12.3 の世界列挙（前文 SU の
 * 世界：x∈{1,2,3}（s={1,2,3} の pop）、u∈{1,2,3,5,9}（入力サンプル））
 * を新規実走して取得したもので、アプリ出力・既存テストからは作っていない。
 *
 * 対象欠陥（バッチ111 survlen の残余障壁）：
 * - E12／F4／F6／F10：同一コンテナへの len() 再呼出が毎回新規 identity の
 *   UNK を返し、2つの len 述語が相関しなかった（アプリ {0,1,2} に対し
 *   オラクル {0,2}（F10 は {1}））。
 * - E4：dict の原子×具体値キー基数（{u:1, 5:2}）は __atomAmb のため
 *   対分析へ到達しなかった（アプリ {0,1,2} に対しオラクル {0,2}）。
 * 是正：(1) relCons111 の合同検査——同一対への相反する等値要求の同時
 * 登録を到達不能とする。ただし注記は len() 時点の実状態から都度計算
 * される dict／実集合由来（prov113）のものに限る（中継集合の注記は
 * 変更経路が要素列へ反映されない形で古くなりうるため合同検査に使わない）。
 * (2) dictCardRelAmb113——変更・削除由来の曖昧さ標識が一切無い
 * __atomAmb dict に限り、基数を格納キー対の等値へ帰着させる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";

async function worlds(code) {
  const r = await py.simulate(PRE + code, structuredClone(py.model.defaults));
  const s = (r.paths || []).map((p) => (p.error ? 'ERR:' + String(p.error.message || p.error).split('：')[0].split(':')[0] : p.outputs.map((o) => o.text).join('\n'))).sort();
  return [...new Set(s)].sort();
}

/* ---- 対象5形（全件オラクル完全一致） ---- */

test('E12: dict リテラルの len 再呼出が相関する', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if len({x: 1, u: 2}) == 1 else 0))"),
    ['0', '2'],
  );
});

test('F4: 変数保持 dict の len 再呼出が相関する', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\nprint((1 if len(d) == 1 else 0) + (1 if len(d) == 1 else 0))"),
    ['0', '2'],
  );
});

test('F6: 原子×具体値 dict の len 再呼出が相関する', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({u: 1, 5: 2}) == 1 else 0) + (1 if len({u: 1, 5: 2}) == 1 else 0))"),
    ['0', '2'],
  );
});

test('F10: len==1 と len==2 は同時成立しない', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if len({x: 1, u: 2}) == 2 else 0))"),
    ['1'],
  );
});

test('E4: dict 原子×具体値キー基数が u == 5 と相関する', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({u: 1, 5: 2}) == 1 else 0) + (1 if u == 5 else 0))"),
    ['0', '2'],
  );
});

/* ---- 位置×順序×表面の変形 ---- */

test('順序逆転（len==2 が先）でも同時成立しない', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 2 else 0) + (1 if len({x: 1, u: 2}) == 1 else 0))"),
    ['1'],
  );
});

test('!= 形の再呼出も相関する', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) != 1 else 0) + (1 if len({x: 1, u: 2}) != 1 else 0))"),
    ['0', '2'],
  );
});

test('== と != の混在は常に合計 1', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if len({x: 1, u: 2}) != 1 else 0))"),
    ['1'],
  );
});

test('入れ子 if 表面でも相関する', async () => {
  assert.deepEqual(
    await worlds("if len({x: 1, u: 2}) == 1:\n    if len({x: 1, u: 2}) == 1:\n        print(2)\n    else:\n        print(1)\nelse:\n    print(0)"),
    ['0', '2'],
  );
});

test('3回呼出（==1, ==1, ==2）の合計は {1, 2}', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if len({x: 1, u: 2}) == 1 else 0) + (1 if len({x: 1, u: 2}) == 2 else 0))"),
    ['1', '2'],
  );
});

/* ---- E4 の変形 ---- */

test('E4 逆順（u == 5 が先）でも相関する', async () => {
  assert.deepEqual(
    await worlds("print((1 if u == 5 else 0) + (1 if len({u: 1, 5: 2}) == 1 else 0))"),
    ['0', '2'],
  );
});

test('E4 len==2 形は u == 5 と排他で常に合計 1', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({u: 1, 5: 2}) == 2 else 0) + (1 if u == 5 else 0))"),
    ['1'],
  );
});

test('E4 対照 u == 9（キー対と無関係な具体値）は独立', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({u: 1, 5: 2}) == 1 else 0) + (1 if u == 9 else 0))"),
    ['0', '1'],
  );
});

test('E4 具体値 9 の変形も相関する', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({u: 1, 9: 2}) == 1 else 0) + (1 if u == 9 else 0))"),
    ['0', '2'],
  );
});

test('E4 3項形（len==1, u==5, len==2）の合計は {1, 2}', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({u: 1, 5: 2}) == 1 else 0) + (1 if u == 5 else 0) + (1 if len({u: 1, 5: 2}) == 2 else 0))"),
    ['1', '2'],
  );
});

/* ---- 変更操作×観測タイミング（相関の失効と保持） ---- */

test('変更が2回の観測の後なら相関はそのまま効く', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0) + (1 if len(d) == 1 else 0)\nd[9] = 3\nprint(a)"),
    ['0', '2'],
  );
});

test('clear＋再格納の後は新しい基数で観測される（到達可能世界を落とさない）', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd.clear()\nd[7] = 1\nprint(a + (1 if len(d) == 1 else 0))"),
    ['1', '2'],
  );
});

/* 中継集合への add は注記が古くなりうる表面のため、合同検査の対象外に
 * したことの保持ピン：ベース（バッチ111）と同一の提示世界を保ち、
 * 到達可能な世界を落とさない（オラクル {0,1,2} と一致） */
test('保持: 中継集合への add を挟んでも世界を落とさない', async () => {
  assert.deepEqual(
    await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.add(9)\nprint(a + (1 if len(t) == 2 else 0))"),
    ['0', '1', '2'],
  );
});

/* ---- 従来から正確な形の保持 ---- */

test('保持: SURV-LEN 正本形（バッチ111）は不変', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if u == 5 else 0))"),
    ['0', '1'],
  );
});

test('保持: 変数保持 len（F3 形）の再比較相関は不変', async () => {
  assert.deepEqual(
    await worlds("n = len({x: 1, u: 2})\nprint((1 if n == 1 else 0) + (1 if n == 1 else 0))"),
    ['0', '2'],
  );
});

test('保持: 原子×具体値の集合形（__symLen95 経路）は不変', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({u, 5}) == 1 else 0) + (1 if len({u, 5}) == 1 else 0))"),
    ['0', '2'],
  );
});

test('保持: 対照 K=2 は到達可能な 2 を落とさない', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if u == 2 else 0))"),
    ['0', '1', '2'],
  );
});
