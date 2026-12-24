/* 修正バッチ121 set121 レーン（RG-1575：集合 len 相関家族の *_update
 * 原子引数・素朴形と集合三角形の全分割一致述語形における提示乖離）の
 * 回帰テスト。期待値はいずれも実 CPython 3.12.3 の標本域
 * （x∈{1,2,3}（s={1,2,3} の pop）、u,w∈{1,2,3,5,9}）・拡大域
 * （u,w∈0..30＋{100,999}）の両域列挙を新規実走して取得したもので、
 * アプリ出力からは作っていない（両域で全形一致を確認済み）。
 * 証拠は work/fix121/（gen121.py／oracle121.json／set121-report.md）。
 *
 * 是正機構（js/types/python/engine.js）：
 * - relayEffMut117 が *_update 系を追跡対象外（unknown）としており、
 *   変更後の len が変更前の要素列から作る __symLenRel111 注記
 *   （fresh115=false で制約検証の対象外）に落ち、変更後の各述語が
 *   {1,2} の範囲で無相関に分岐していたのが根因。difference_update は
 *   引数辺を drop 辺として積み、intersection_update／
 *   symmetric_difference_update は引数辺（aSides121）と lenParts117 の
 *   数え方（mode121='iu117'／'sdu117'）で基数を厳密に数えるよう是正。
 *   系列合成も、代数で厳密に畳める範囲（DU→add の drop 相殺・未確定
 *   drop の条件付き相殺（undropOf121）、モード後の DU の恒等式畳み、
 *   IU∘IU の共通部分・SDU∘SDU の対称差・IU→SDU の2段式
 *   （mode121='iuSdu121'）、モード後の pop の個数補正、モード前の
 *   drop と SDU の反転解決）は追跡し、畳めない合成（pop の後の
 *   *_update、SDU→IU 等）は従来どおり unknown へ倒す。
 * - 集合三角形（未確定対2組以上）は cardRel111 が届かず素 UNK に
 *   落ちていたため、中継集合・具体集合の両 len 分岐に dictGen117 と
 *   対になる分割格子（lenParts117）の受け皿を追加。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const PREW = PRE + "w = int(input())\n";

async function worlds(code, pre) {
  const r = await py.simulate((pre || PRE) + code, structuredClone(py.model.defaults));
  const s = (r.paths || []).map((p) => (p.error ? 'ERR:' + String(p.error.message || p.error).split('：')[0].split(':')[0] : p.outputs.map((o) => o.text).join('\n'))).sort();
  return [...new Set(s)].sort();
}

const M25 = (upd) => "t = {x, u}\na = (1 if len(t) == 1 else 0)\nt." + upd + "\nprint(a + (1 if len(t) == 1 else 0))";

/* --- RG-1575 正本24形のうち過大提示13形 --- */
test('SDU9-M25', async () => {
  assert.deepEqual(await worlds(M25('symmetric_difference_update({9})')), ["0", "1"]);
});
test('SDUfull-M25', async () => {
  assert.deepEqual(await worlds(M25('symmetric_difference_update({9, 1, 2, 3})')), ["0", "1"]);
});
test('DUargU-M25', async () => {
  assert.deepEqual(await worlds(M25('difference_update({u})')), ["1"]);
});
test('IUargU-M25', async () => {
  assert.deepEqual(await worlds(M25('intersection_update({u})')), ["1", "2"]);
});
test('SDUargU-M25', async () => {
  assert.deepEqual(await worlds(M25('symmetric_difference_update({u})')), ["1"]);
});
test('S2-a1-bEq2', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.symmetric_difference_update({9})\nprint(a + (1 if len(t) == 2 else 0))"), ["0", "2"]);
});
test('S6-B-eq1+eq2', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.symmetric_difference_update({9})\nprint((1 if len(t) == 1 else 0) + (1 if len(t) == 2 else 0))"), ["0", "1"]);
});
for (const [nm, pred] of [['ge1', '>= 1'], ['ne0', '!= 0'], ['lt99', '< 99'], ['gt0', '> 0'], ['le3', '<= 3'], ['le99', '<= 99']]) {
  test('SET-tri-' + nm, async () => {
    assert.deepEqual(await worlds("t = {x, u, w}\nprint(1 if len(t) " + pred + " else 0)", PREW), ["1"]);
  });
  test('DICT-tri-' + nm + ' (保持対照)', async () => {
    assert.deepEqual(await worlds("print(1 if len({x: 1, u: 2, w: 3}) " + pred + " else 0)", PREW), ["1"]);
  });
}

/* --- 喪失方向1形 --- */
test('S9-a2-bEq3 (喪失方向)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 2 else 0)\nt.symmetric_difference_update({9})\nprint(a + (1 if len(t) == 3 else 0))"), ["0", "1", "2"]);
});

/* --- 一致形（保持ピン） --- */
test('DU-M25 (保持)', async () => {
  assert.deepEqual(await worlds(M25('difference_update({9})')), ["0", "1", "2"]);
});
test('IU-M25 (保持)', async () => {
  assert.deepEqual(await worlds(M25('intersection_update({9, 1, 2, 3})')), ["0", "1", "2"]);
});
test('S10-a2-bEq1 (保持)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 2 else 0)\nt.symmetric_difference_update({9})\nprint(a + (1 if len(t) == 1 else 0))"), ["0", "1", "2"]);
});
test('S4-tri-a1-bEq2 (保持)', async () => {
  assert.deepEqual(await worlds("t = {x, u, w}\na = (1 if len(t) == 1 else 0)\nt.symmetric_difference_update({9})\nprint(a + (1 if len(t) == 2 else 0))", PREW), ["0", "1", "2"]);
});

/* --- 隣接変種：裸の変更後述語 --- */
test('DUargU-postEq0', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.difference_update({u})\nprint(1 if len(t) == 0 else 0)"), ["0", "1"]);
});
test('DUargU-postEq2', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.difference_update({u})\nprint(1 if len(t) == 2 else 0)"), ["0"]);
});
test('IUargU-postEq1', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.intersection_update({u})\nprint(1 if len(t) == 1 else 0)"), ["1"]);
});
test('IUargU-postEq2', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.intersection_update({u})\nprint(1 if len(t) == 2 else 0)"), ["0"]);
});
test('SDU9-postEq3', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.symmetric_difference_update({9})\nprint(1 if len(t) == 3 else 0)"), ["0", "1"]);
});
test('SDUargU-postEq0', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.symmetric_difference_update({u})\nprint(1 if len(t) == 0 else 0)"), ["0", "1"]);
});

/* --- 隣接変種：系列合成 --- */
test('DU9-add9-B23 (DU→add の drop 相殺)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.difference_update({9})\nt.add(9)\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 3 else 0))"), ["1"]);
});
test('disc9-add9-B23 (discard→add の drop 相殺)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.discard(9)\nt.add(9)\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 3 else 0))"), ["1"]);
});
test('SDU9-DU9-B12 (SDU→DU 合成)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.symmetric_difference_update({9})\nt.difference_update({9})\nprint((1 if len(t) == 1 else 0) + (1 if len(t) == 2 else 0))"), ["1"]);
});
test('IUargU-add9-B12 (IU→add 合成)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.intersection_update({u})\nt.add(9)\nprint((1 if len(t) == 1 else 0) + (1 if len(t) == 2 else 0))"), ["1"]);
});
test('SDU9-add5-B23 (SDU→相異なる値の add)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.symmetric_difference_update({9})\nt.add(5)\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 3 else 0))"), ["0", "1"]);
});

/* --- 隣接変種：三角形担体への *_update --- */
test('C3-SDU9-A12', async () => {
  assert.deepEqual(await worlds("t = {x, u, w}\na = (1 if len(t) == 1 else 0)\nt.symmetric_difference_update({9})\nprint(a + (1 if len(t) == 2 else 0))", PREW), ["0", "1", "2"]);
});
test('C3-SDUfull-A11', async () => {
  assert.deepEqual(await worlds("t = {x, u, w}\na = (1 if len(t) == 1 else 0)\nt.symmetric_difference_update({9, 1, 2, 3})\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["0", "1"]);
});
test('C3-IUargUW-A22', async () => {
  assert.deepEqual(await worlds("t = {x, u, w}\na = (1 if len(t) == 2 else 0)\nt.intersection_update({u, w})\nprint(a + (1 if len(t) == 2 else 0))", PREW), ["0", "1", "2"]);
});
test('C3-DUargU-A31', async () => {
  assert.deepEqual(await worlds("t = {x, u, w}\na = (1 if len(t) == 3 else 0)\nt.difference_update({u})\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["0", "1"]);
});

/* --- 隣接変種：三角形の他述語 --- */
test('TRI-eq2+eq3', async () => {
  assert.deepEqual(await worlds("t = {x, u, w}\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 3 else 0))", PREW), ["0", "1"]);
});
test('TRI-ge2', async () => {
  assert.deepEqual(await worlds("t = {x, u, w}\nprint(1 if len(t) >= 2 else 0)", PREW), ["0", "1"]);
});

/* --- 隣接変種：系列合成の事前／事後相関（gen121 全列挙で是正を確認した
 * 形。期待値は oracle121.json＝実 CPython 3.12.3 拡大域の実走由来） --- */
test('SDU9-add5-A11 (SDU→add の事前相関)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.symmetric_difference_update({9})\nt.add(5)\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["0", "1"]);
});
test('DUargU-addX-A11 (DU→add の未確定 drop 相殺)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.difference_update({u})\nt.add(x)\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["1", "2"]);
});
test('DUargU-addX-A21 (DU→add の未確定 drop 相殺)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 2 else 0)\nt.difference_update({u})\nt.add(x)\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["1", "2"]);
});
test('DUargU-addU-A11 (DU→同一値 add の drop 相殺)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.difference_update({u})\nt.add(u)\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["0", "2"]);
});
test('IUargU-SDUargU-A11 (IU→SDU 合成)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.intersection_update({u})\nt.symmetric_difference_update({u})\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["0", "1"]);
});
test('IUargU-SDUargU-A22 (IU→SDU 合成)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 2 else 0)\nt.intersection_update({u})\nt.symmetric_difference_update({u})\nprint(a + (1 if len(t) == 2 else 0))", PREW), ["0", "1"]);
});
test('IUargU-SDUargU-B21 (IU→SDU 合成)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.intersection_update({u})\nt.symmetric_difference_update({u})\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 1 else 0))", PREW), ["0"]);
});
test('SDU9-SDU9-A11 (SDU→SDU は恒等)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.symmetric_difference_update({9})\nt.symmetric_difference_update({9})\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["0", "2"]);
});
test('IU9-IUfull-A12 (IU→IU は引数の共通部分)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.intersection_update({9})\nt.intersection_update({9, 1, 2, 3})\nprint(a + (1 if len(t) == 2 else 0))", PREW), ["0", "1"]);
});
test('SDU9-DU9-A12 (SDU→DU 合成の事前相関)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.symmetric_difference_update({9})\nt.difference_update({9})\nprint(a + (1 if len(t) == 2 else 0))", PREW), ["0", "1"]);
});
test('DU9-SDU9-A11 (DU→SDU 合成：drop は反転側で解決)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.difference_update({9})\nt.symmetric_difference_update({9})\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["0", "1"]);
});
test('SDU9-disc9-A11 (SDU→discard はモード後の drop)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.symmetric_difference_update({9})\nt.discard(9)\nprint(a + (1 if len(t) == 1 else 0))", PREW), ["0", "1", "2"]);
});
test('SDU9-pop-B21 (SDU→pop は個数補正で合成)', async () => {
  assert.deepEqual(await worlds("t = {x, u}\nt.symmetric_difference_update({9})\nt.pop()\nprint((1 if len(t) == 2 else 0) + (1 if len(t) == 1 else 0))", PREW), ["0", "1"]);
});
