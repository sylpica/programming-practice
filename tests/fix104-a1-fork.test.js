// バッチ104 A1（系列・フォーク機構側）の是正固定テスト。
// 期待値は全て実 CPython 3.12.3 の世界列挙オラクル
// （work/fix104/cp0-work/oracle-target.json）に基づく。
// 対象:
//   MECH-2 lit-popu_delx_setx-getiu   オラクル 全15世界 KeyError
//     → 従来は再格納値 'z' を確定提示（FAB）。パス複写先で2段目削除の
//       フォーク記録に fatal 印が付かず被覆規則 (d) が届かなかった。
//   MECH-3 lit-delu_popx_setdefu_delx-getix オラクル 全15世界 KeyError
//     → 従来は確定値を捏造提示。分岐削除で記録が残らず、条件付き
//       再追加で戻ったエントリが被覆されなかった。
//   MECH-4 lit-delx_popu_setdefu-getix オラクル 'z' 3世界／KeyError 12世界
//     → 従来は成功世界 'z' のパス自体が欠落（CHECK）。既定値つき pop の
//       分岐削除を fatal 扱いしたため成功世界まで被覆されていた。
//   RG1 W-upd1-popx-refeed-len オラクル '1' 6世界／'2' 9世界・エラーなし
//     → 従来は存在しない KeyError パスを提示（SPURIOUS-ERR）。同一性
//       ヒット＋被覆なしの形は分岐しない（identityHitSafe104）。
//   OD clear odUpd1-delx_clear-getiu オラクル 全15世界 KeyError
//     → 従来は全世界 KeyError が無言（MISSING-ERR）。clear の曖昧印
//       正規化＋ nativeScanFork99 の空画定で確定 KeyError を提示する。
// 隣接保持: 変更なしの素の未確定参照は未確定のまま（確定化しない）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import '../js/types/javascript/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
  .map((e) => (typeof e === 'string' ? e : (e.category ? e.category + ': ' : '') + (e.message || '')));
const texts = (r) => (r.paths || []).map((p) => (p.outputs || []).map((o) => o.text).join('\n'));
const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";

test('fix104-a1 MECH-2: 再格納値の捏造をせず全パス KeyError', async () => {
  const r = await run(SU + "d={x: 'a', u: 'b', 5: 'c'}\nd.pop(u, None)\ndel d[x]\nd[x]='z'\nprint(d[u])\n");
  assert.ok(errors(r).length > 0, 'KeyError パスが提示されること');
  assert.ok(errors(r).every((e) => e.includes('KeyError')), JSON.stringify(errors(r)));
  assert.ok(texts(r).every((t) => t === '' || t.includes('実行時に決まる')), JSON.stringify(texts(r)));
});

test('fix104-a1 MECH-3: setdefu 交差でも確定値を捏造しない', async () => {
  const r = await run(SU + "d={x: 'a', u: 'b', 5: 'c'}\ndel d[u]\nd.pop(x)\nd.setdefault(u, 'z')\ndel d[x]\nprint(d[x])\n");
  assert.ok(errors(r).length > 0, 'KeyError パスが提示されること');
  assert.ok(errors(r).every((e) => e.includes('KeyError')), JSON.stringify(errors(r)));
  assert.ok(texts(r).every((t) => t === '' || t.includes('実行時に決まる')), JSON.stringify(texts(r)));
});

test('fix104-a1 MECH-4: 成功世界 z のパスと KeyError パスを両方提示する', async () => {
  const r = await run(SU + "d={x: 'a', u: 'b', 5: 'c'}\ndel d[x]\nd.pop(u, None)\nd.setdefault(u, 'z')\nprint(d[x])\n");
  assert.ok(texts(r).some((t) => t === 'z'), JSON.stringify(texts(r)));
  assert.ok(errors(r).some((e) => e.includes('KeyError')), JSON.stringify(errors(r)));
  assert.ok(texts(r).every((t) => t === 'z' || t === '' || t.includes('実行時に決まる')), JSON.stringify(texts(r)));
});

test('fix104-a1 RG1: refeed 後の len に存在しない KeyError パスを作らない', async () => {
  const r = await run(SU + "d={}\nd.update({x: 'a', u: 'b', 5: 'c'})\nd.pop(x, None)\ne={}\nfor k in d:\n    e[k]=d[k]\nd=e\nprint(len(d))\n");
  assert.deepEqual(errors(r), [], JSON.stringify(errors(r)));
});

test('fix104-a1 OD clear: clear 後の getitem は確定 KeyError を提示する', async () => {
  const r = await run(SU + "from collections import ChainMap, OrderedDict, defaultdict\nd=OrderedDict()\nd.update({x: 'a', u: 'b', 5: 'c'})\ndel d[x]\nd.clear()\nprint(d[u])\n");
  assert.ok(errors(r).some((e) => e.includes('KeyError')), JSON.stringify(errors(r)));
  assert.ok(texts(r).every((t) => t === ''), JSON.stringify(texts(r)));
});

test('fix104-a1 隣接保持: 素の未確定参照は未確定のまま', async () => {
  const r = await run(SU + "d={x: 'a', u: 'b', 5: 'c'}\nprint(d[u])\n");
  assert.deepEqual(errors(r), []);
  assert.ok(texts(r).every((t) => t.includes('実行時に決まる')), JSON.stringify(texts(r)));
});
