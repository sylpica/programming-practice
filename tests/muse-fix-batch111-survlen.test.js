/* 修正バッチ111 SURV-LEN レーン（RG-1521／SURV-LEN 複合 len 相関家族）の
 * 回帰テスト。期待値はいずれも実 CPython 3.12.3 の世界列挙（前文 SU の
 * 世界：x∈{1,2,3}（s={1,2,3} の pop）、u∈{1,2,3,5,9}（入力サンプル））
 * を新規実走して取得したもので、アプリ出力・既存テストからは作っていない。
 * 機構：len({x:1,u:2})／len({x,u}) の基数はキー対 (x, u) の等値だけで
 * 決まる（1 if x==u else 2）。従来は len が相関を持たない素 UNK として
 * 返り、len==1 と u==5 が独立に分岐して到達不能な確定値 '2' を提示した。
 * 是正は基数の帰着注記（__symLenRel111）＋関係制約（relCons111）による。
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

/* 正本7件（RNDC 群）＋一般形（N38C／N39C 群）の代表。全件オラクル {0, 1} */
const SURV = [
  "print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if u == 5 else 0))",
  "print((1 if len({x, u}) == 1 else 0) + (1 if u == 5 else 0))",
  "print((1 if len({x, u}) == 1 else 0) + (1 if u == 9 else 0))",
  "print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if u == 9 else 0))",
];
for (const [i, code] of SURV.entries()) {
  test(`SURV-LEN 正本形${i + 1}: 到達不能な '2' を提示しない`, async () => {
    assert.deepEqual(await worlds(code), ['0', '1']);
  });
}

test('SURV-LEN 逆順形（u==5 が先）でも相関が保たれる', async () => {
  assert.deepEqual(
    await worlds("print((1 if u == 5 else 0) + (1 if len({x: 1, u: 2}) == 1 else 0))"),
    ['0', '1'],
  );
});

test('SURV-LEN 変数経由（n = len(...)）でも相関が保たれる', async () => {
  assert.deepEqual(
    await worlds("n = len({x: 1, u: 2})\nprint((1 if n == 1 else 0) + (1 if u == 5 else 0))"),
    ['0', '1'],
  );
});

test('SURV-LEN 集合変数経由（t = {x, u}）でも相関が保たれる', async () => {
  assert.deepEqual(
    await worlds("t = {x, u}\nprint((1 if len(t) == 1 else 0) + (1 if u == 5 else 0))"),
    ['0', '1'],
  );
});

/* 対照：K=2 は x の候補内であり '2' が実際に到達可能（全件オラクル一致） */
test('対照 K=2: 到達可能な 2 を落とさない', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if u == 2 else 0))"),
    ['0', '1', '2'],
  );
  assert.deepEqual(
    await worlds("print((1 if len({x, u}) == 1 else 0) + (1 if u == 2 else 0))"),
    ['0', '1', '2'],
  );
});

/* 対照：len 単独・len==2 形は従来どおり正確 */
test('対照 len 単独形と len==2 形', async () => {
  assert.deepEqual(await worlds("print(1 if len({x: 1, u: 2}) == 1 else 0)"), ['0', '1']);
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 2 else 0) + (1 if u == 5 else 0))"),
    ['0', '1', '2'],
  );
});

/* 保持ピン：同一 len 値の再比較は原子同一性で相関する（F3 形） */
test('保持: n == 1 の再比較は相関する', async () => {
  assert.deepEqual(
    await worlds("n = len({x: 1, u: 2})\nprint((1 if n == 1 else 0) + (1 if n == 1 else 0))"),
    ['0', '2'],
  );
});

/* 保持ピン：原子×具体値の集合形（既存 __symLen95 経路）は不変 */
test('保持: len({u, 5}) と u == 5 の相関', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({u, 5}) == 1 else 0) + (1 if u == 5 else 0))"),
    ['0', '2'],
  );
});
