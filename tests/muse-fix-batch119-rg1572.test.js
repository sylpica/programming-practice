/* 修正バッチ119 mut119 レーン（RG-1572／鮮度ゲート検出ギャップ）の
 * 回帰テスト。第42試行 G-02 で、鮮度ゲート（__relayMut115／fresh115）への
 * 変異 M115-1（fresh115 常時 true 化）・M115-9（__relayMut115 標識反転）が
 * 非等価（逐語プローブで挙動差あり）ながら現行回帰テスト集合で未検出と
 * 裁定された（正本：work/conv-r43-evidence/g01-report.md §2.5）。
 * 原因は、バッチ117で add 形が格子経路（__relayEff117）へ移り、バッチ115
 * 時代に両変異を検出していた add 形 M25保持テストが検出力を失ったこと。
 * *_update 系（difference_update／intersection_update／
 * symmetric_difference_update）は __relayEff117 で unknown に倒れるため
 * 鮮度ゲート経路に依存し続ける。本ファイルはその3メソッド全種について
 * M25保持形（変更前の len 観測を変数へ保持し、変更後の len 観測と合算
 * する形）を覆う。
 *
 * 期待値はいずれも実 CPython 3.12.3 の標本世界列挙（x∈{1,2,3}
 * （s={1,2,3} の pop）、u∈{1,2,3,5,9}（入力サンプル））を本バッチで
 * 新規実走して取得したもので、アプリ出力からは作っていない
 * （列挙スクリプトと結果は work/fix119/mut119-work/oracle119.py）。
 * symmetric_difference_update 形は、第1観測を len==2 側に置いた形
 * （a=(len==2), 変更後 (len==1)）を採用した。第1観測 len==1／変更後
 * len==1 の素朴形は正本アプリ出力 {0,1,2} が実 CPython {0,1} と食い違い
 * （捏造方向の別所見）、回帰テスト化できないため採用していない
 * （経緯は work/fix119/mut119-report.md）。
 *
 * 検出実証（work/fix119/mut119-work/）：正本では3件全て pass。
 * M115-1／M115-9 を g01 報告書 §2 の定義どおりに適用したコピーでは、
 * DU形・IU形が {0,2}（世界 "1" の喪失）、SDU形が {1} へ変質し、
 * 3件全て fail することを実測した。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";

async function worlds(code, pre) {
  const r = await py.simulate((pre || PRE) + code, structuredClone(py.model.defaults));
  const s = (r.paths || []).map((p) => (p.error ? 'ERR:' + String(p.error.message || p.error).split('：')[0].split(':')[0] : p.outputs.map((o) => o.text).join('\n'))).sort();
  return [...new Set(s)].sort();
}

test('RG-1572 DU-M25保持: difference_update を挟んでも変更前後の len 観測の相関が保持される（鮮度ゲート経路）', async () => {
  assert.deepEqual(
    await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.difference_update({9})\nprint(a + (1 if len(t) == 1 else 0))"),
    ['0', '1', '2'],
  );
});

test('RG-1572 IU-M25保持: intersection_update を挟んでも変更前後の len 観測の相関が保持される（鮮度ゲート経路）', async () => {
  assert.deepEqual(
    await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.intersection_update({9, 1, 2, 3})\nprint(a + (1 if len(t) == 1 else 0))"),
    ['0', '1', '2'],
  );
});

test('RG-1572 SDU-M25保持: symmetric_difference_update を挟んでも変更前後の len 観測の相関が保持される（鮮度ゲート経路）', async () => {
  assert.deepEqual(
    await worlds("t = {x, u}\na = (1 if len(t) == 2 else 0)\nt.symmetric_difference_update({9})\nprint(a + (1 if len(t) == 1 else 0))"),
    ['0', '1', '2'],
  );
});
