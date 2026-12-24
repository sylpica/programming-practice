/* 修正バッチ119 mut119 レーン（RG-1573／全分割一致ショートカット
 * 検出ギャップ）の回帰テスト。第42試行 G-02 で、格子比較の全分割一致
 * ショートカットへの変異 M117-2（BOOL(true)→BOOL(false)）が非等価
 * （逐語プローブで挙動差あり）ながら現行回帰テスト集合で未検出と
 * 裁定された（正本：work/conv-r43-evidence/g01-report.md §2.5）。
 * 原因は、batch117-len テスト38件の述語が全て ==k 形であり、基数の
 * 全分割で述語が一致する形（全分割一致形）を含まないこと。本ファイルは
 * 三角形 dict {x:1, u:2, w:3}（キー辺3本・基数 {1,2,3} の3値）に対し、
 * >=／!=／<／>／<= の各演算子で全分割一致となる述語形を覆う。
 * いずれの形でも、基数が 1／2／3 のどの分割でも述語は真になるため、
 * 正しい出力は全世界で {1} である。
 *
 * 期待値はいずれも実 CPython 3.12.3 の標本世界列挙（x∈{1,2,3}
 * （s={1,2,3} の pop）、u,w∈{1,2,3,5,9}（入力サンプル））を本バッチで
 * 新規実走して取得したもので、アプリ出力からは作っていない
 * （列挙スクリプトと結果は work/fix119/mut119-work/oracle119.py）。
 * なお集合リテラル {x, u, w} への同型（SET-tri）は、正本アプリ出力が
 * {0,1} で実 CPython {1} と食い違う（別経路の別所見）ため本ファイル
 * には含めていない（経緯は work/fix119/mut119-report.md）。
 *
 * 検出実証（work/fix119/mut119-work/）：正本では6件全て pass。
 * M117-2 を g01 報告書 §2 の定義どおりに適用したコピーでは、
 * 6件全てが {0} へ変質し fail することを実測した。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const PREW = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\n";

async function worlds(code, pre) {
  const r = await py.simulate((pre || PREW) + code, structuredClone(py.model.defaults));
  const s = (r.paths || []).map((p) => (p.error ? 'ERR:' + String(p.error.message || p.error).split('：')[0].split(':')[0] : p.outputs.map((o) => o.text).join('\n'))).sort();
  return [...new Set(s)].sort();
}

test('RG-1573 全分割一致 len>=1: 三角形 dict の基数は全分割で >=1', async () => {
  assert.deepEqual(
    await worlds("print(1 if len({x: 1, u: 2, w: 3}) >= 1 else 0)"),
    ['1'],
  );
});

test('RG-1573 全分割一致 len!=0: 三角形 dict の基数は全分割で !=0', async () => {
  assert.deepEqual(
    await worlds("print(1 if len({x: 1, u: 2, w: 3}) != 0 else 0)"),
    ['1'],
  );
});

test('RG-1573 全分割一致 len<99: 三角形 dict の基数は全分割で <99', async () => {
  assert.deepEqual(
    await worlds("print(1 if len({x: 1, u: 2, w: 3}) < 99 else 0)"),
    ['1'],
  );
});

test('RG-1573 全分割一致 len>0: 三角形 dict の基数は全分割で >0', async () => {
  assert.deepEqual(
    await worlds("print(1 if len({x: 1, u: 2, w: 3}) > 0 else 0)"),
    ['1'],
  );
});

test('RG-1573 全分割一致 len<=3: 三角形 dict の基数は全分割で <=3', async () => {
  assert.deepEqual(
    await worlds("print(1 if len({x: 1, u: 2, w: 3}) <= 3 else 0)"),
    ['1'],
  );
});

test('RG-1573 全分割一致 len<=99: 三角形 dict の基数は全分割で <=99', async () => {
  assert.deepEqual(
    await worlds("print(1 if len({x: 1, u: 2, w: 3}) <= 99 else 0)"),
    ['1'],
  );
});
