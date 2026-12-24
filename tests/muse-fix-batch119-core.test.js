/* 修正バッチ119 core119 レーン（2段系列カタログ捏造系の再挑戦）の回帰テスト。
 * 期待値は実 CPython 3.12.3 の標本世界列挙（x∈{1,2,3}（s={1,2,3} の pop）、
 * u∈{1,2,3,5,9}（入力サンプル））で取得したもので、アプリ出力からは作っていない。
 *
 * 是正機構（js/types/python/engine.js の compare 内、バッチ90 の dictR90 ブロック）：
 * 相関キー dict への所属は従来、代表 dict の同一性ヒット（dictKeyRelLookup）だけで
 * 確定していたが、このブロックだけ削除記録（__delKeys98／担体の __goneKeys100）
 * との衝突ガードが無かった。そのため pop(x) で削除済みのキー x について、
 * 後段の del d[u]（u は x と衝突しうる）の記録がある状態で x in d が True に
 * 捏造されていた（カタログ upd1-popx_delu-memx：オラクル {False, KeyError} に
 * 対しアプリ {True, KeyError}）。バッチ100 A1 の cwContains／スナップショット
 * 所属／汎用 isDict 所属の各ガードと同作法で、削除記録キーと針が 'indet'／
 * 'maybe' の形は所属を確定せず未確定へ倒す。適用範囲は同一性ヒットがある形に
 * 限り（ヒットが無い形は後段の不在証明に委ねる）、再格納で失効印
 * （__reAdd103）が付いた記録は被覆判定の既存作法どおり数えない。
 * オラクル（標本列挙）：popx→delu→memx は {False:12, KeyError:3}、
 * popx→delu→getx は {KeyError:15}、構築直後の memx は {True:15}、
 * delx→updU→memu と setx→delu→setx→memx は {True:15}、
 * popx→refeed→popu→refeed→memx は {False:15}。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const UNDET = '実行時に決まる：値';

async function worlds(code) {
  const r = await py.simulate(PRE + code, structuredClone(py.model.defaults));
  return (r.paths || []).map((p) => (p.error ? 'ERR:' + String(p.error.message || p.error).split('：')[0].split(':')[0] : p.outputs.map((o) => o.text).join('\n')));
}

const BUILDS = {
  upd1: "d={}\nd.update({x: 'a', u: 'b', 5: 'c'})\n",
  lit: "d={x: 'a', u: 'b', 5: 'c'}\n",
  updT: "d={5: 'c'}\nd.update({x: 'a'})\nd.update({u: 'b'})\n",
};

for (const [name, build] of Object.entries(BUILDS)) {
  test(`batch119 ${name}-popx_delu-memx: 削除済みキーの所属を True に捏造しない`, async () => {
    const ws = await worlds(build + "d.pop(x)\ndel d[u]\nprint(x in d)\n");
    assert.ok(!ws.includes('True'), `True が提示された: ${JSON.stringify(ws)}`);
    assert.ok(ws.some((w) => w === 'ERR:KeyError'), `KeyError 世界が落ちた: ${JSON.stringify(ws)}`);
    for (const w of ws) assert.ok(w === 'ERR:KeyError' || w === 'False' || w === UNDET, `想定外の提示: ${w}`);
  });
}

test('batch119 upd1-popx_delu-getx: 全世界 KeyError（オラクル完全一致）', async () => {
  const ws = await worlds(BUILDS.upd1 + "d.pop(x)\ndel d[u]\nprint(d[x])\n");
  assert.ok(ws.length >= 1 && ws.every((w) => w === 'ERR:KeyError'), JSON.stringify(ws));
});

test('batch119 upd1 base memx: 削除が無い形の True 確定は保持する', async () => {
  const ws = await worlds(BUILDS.upd1 + "print(x in d)\n");
  assert.deepEqual([...new Set(ws)], ['True']);
});

test('batch119 upd1-popx-memx: 1段削除だけでは True を提示しない（従来保持）', async () => {
  const ws = await worlds(BUILDS.upd1 + "d.pop(x)\nprint(x in d)\n");
  assert.ok(!ws.includes('True'), JSON.stringify(ws));
});

test('batch119 upd1-delx_updU-memu: 再追加（update）後の True 確定は保持する', async () => {
  const ws = await worlds(BUILDS.upd1 + "del d[x]\nd.update({u: 'w'})\nprint(u in d)\n");
  assert.deepEqual([...new Set(ws)], ['True']);
});

test('batch119 upd1-setx_delu_setx-memx: 再追加（setitem）後の True 確定は保持する', async () => {
  const ws = await worlds(BUILDS.upd1 + "d[x]='z'\ndel d[u]\nd[x]='z'\nprint(x in d)\n");
  assert.deepEqual([...new Set(ws)], ['True']);
});

test('batch119 upd1-popx_refeed_popu_refeed-memx: refeed 経由の False 確定は保持する', async () => {
  const ws = await worlds(BUILDS.upd1 + "d.pop(x)\ne={}\nfor k in d:\n    e[k]=d[k]\nd=e\nd.pop(u, None)\ne={}\nfor k in d:\n    e[k]=d[k]\nd=e\nprint(x in d)\n");
  assert.ok(ws.length >= 1 && ws.every((w) => w === 'False'), JSON.stringify(ws));
});

test('batch119 upd1-popx_delu-notmemx: 補完側でも False を捏造しない', async () => {
  const ws = await worlds(BUILDS.upd1 + "d.pop(x)\ndel d[u]\nprint(x not in d)\n");
  assert.ok(!ws.includes('False'), JSON.stringify(ws));
  assert.ok(ws.some((w) => w === 'ERR:KeyError'), JSON.stringify(ws));
});
