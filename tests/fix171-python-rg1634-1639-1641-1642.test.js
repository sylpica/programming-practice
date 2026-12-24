/* 修正バッチ171 レーンC 回帰テスト（RG-1634／RG-1639／RG-1641／RG-1642）。
 * 真値は全件 実 CPython 3.12.3 の世界列挙で確認した（u は入力値の候補集合、
 * x は {1,2,3} の pop 結果）。kind 'exact' は提示集合と真値の完全一致、
 * kind 'undet' は具体値を出さず未確定提示のみであることのピン。
 * 裁定待ち（バッチ171 レーンF）：`.get`／`in` の同一性ヒット課金は実 CPython
 * では計数されるが、fix109 の保持ピン（RG-1107 行列の保持2セル、統括裁定に
 * よる保持乖離）と同一入力で衝突するため、本バッチでは subGet 経路
 * （1642-aug／read／set-then-read）のみ是正し、get／in は保持側へ戻した。
 * get／in の2ケースはピンから外し、次記録工程の登録裁定材料とする。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKind = (e) => 'ERR:' + String((e && e.message) || e).split(/[：:]/)[0];
const presented = (r) => {
  const vals = (r.paths || []).map((p) => (p.error
    ? errKind(p.error)
    : (p.outputs || []).filter((o) => o.channel === 'print').map((o) => o.text).join('|')));
  if (r.error) vals.push(errKind(r.error));
  return [...new Set(vals)].sort();
};
const SU = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const POP = "s = {1, 2, 3}\nv = s.pop()\ns = s - {2}\n";
const KDEF = "class K:\n    def __init__(self): self.n=0\n    def __hash__(self): self.n+=1; return 1\n    def __eq__(self,o): return self is o\nk=K()\n";

const CASES = [
  // RG-1641: {*s} 単独再構築でも pop 台帳を引き継ぐ
  { id: '1641-star-remove2', kind: 'exact', code: POP + "s = {*s}\ntry:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')\n", truth: ['KeyError2'] },
  { id: '1641-star-remove9', kind: 'exact', code: POP + "s = {*s}\ntry:\n    s.remove(9)\n    print('removed9')\nexcept KeyError:\n    print('KeyError9')\n", truth: ['KeyError9'] },
  { id: '1641-setcall-remove2', kind: 'exact', code: POP + "s = set(s)\ntry:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')\n", truth: ['KeyError2'] },
  { id: '1641-star-len-undet', kind: 'undet', code: POP + "s = {*s}\nprint(len(s))\n" },
  { id: '1641-star-sum-undet', kind: 'undet', code: POP + "s = {*s}\nprint(sum(1 for e in s))\n" },
  // RG-1642: dict 読み取り側の同一性ヒットでも __hash__ を1回数える
  { id: '1642-aug', kind: 'exact', code: KDEF + "d={k:[1]}\nk.n=0\nd[k] += [2]\nprint(k.n, d[k])\n", truth: ['2 [1, 2]'] },
  { id: '1642-read', kind: 'exact', code: KDEF + "d={k:[1]}\nk.n=0\nx=d[k]\nprint(k.n, x)\n", truth: ['1 [1]'] },
  // 1642-get／1642-in は次行の裁定待ち注記により本ファイルではピンしない
  // RG-1642 変異カバー（レーンM 検出）：mappingPairsOf の供給源解決中の課金抑止
  { id: '1642-usermap-dict', kind: 'exact', code: KDEF + "class M:\n    def __init__(self): self.d={k:42}\n    def keys(self): return [k]\n    def __getitem__(self, key): return self.d[key]\nm=M()\nk.n=0\nd2=dict(m)\nprint(k.n, d2[k])\n", truth: ['2 42'] },
  { id: '1642-usermap-update', kind: 'exact', code: KDEF + "class M:\n    def __init__(self): self.d={k:42}\n    def keys(self): return [k]\n    def __getitem__(self, key): return self.d[key]\nm=M()\nk.n=0\ne={}\ne.update(m)\nprint(k.n, e[k])\n", truth: ['2 42'] },
  { id: '1642-set-then-read', kind: 'exact', code: KDEF + "d={k:[1]}\nk.n=0\nd[k]=[9]\nx=d[k]\nprint(k.n, x)\n", truth: ['2 [9]'] },
  // RG-1639: 組込み型同士の @ は TypeError、dunder は発火、未確定は未対応のまま
  { id: '1639-tuple-aug', kind: 'exact', code: "box = (7,)\nbox[0] @= 2\nprint(box[0])\n", truth: ['ERR:TypeError'] },
  { id: '1639-list-aug', kind: 'exact', code: "box = [7]\nbox[0] @= 2\nprint(box[0])\n", truth: ['ERR:TypeError'] },
  { id: '1639-dict-aug', kind: 'exact', code: "box = {'a': 7}\nbox['a'] @= 2\nprint(box['a'])\n", truth: ['ERR:TypeError'] },
  { id: '1639-name-aug', kind: 'exact', code: "x = 7\nx @= 2\nprint(x)\n", truth: ['ERR:TypeError'] },
  { id: '1639-bin', kind: 'exact', code: "print(7 @ 2)\n", truth: ['ERR:TypeError'] },
  { id: '1639-dunder', kind: 'exact', code: "class M:\n    def __matmul__(self,o): return 42\n    def __imatmul__(self,o): return 43\nm = M()\nprint(m @ 2)\nm @= 2\nprint(m)\n", truth: ['42|43'] },
  // RG-1634: タプルとスカラー混在集合の sorted は全世界 TypeError
  { id: '1634-union', kind: 'exact', code: SU + "s2 = {(u, 1)}\ns2 = s2.union({x})\nprint(len(sorted(s2)))\n", truth: ['ERR:TypeError'] },
  { id: '1634-symdiff', kind: 'exact', code: SU + "s2 = {(u, 1)}\ns2 = s2.symmetric_difference({x})\nprint(len(sorted(s2)))\n", truth: ['ERR:TypeError'] },
  { id: '1634-or', kind: 'exact', code: SU + "s2 = {(u, 1)}\ns2 = s2 | {x}\nprint(len(sorted(s2)))\n", truth: ['ERR:TypeError'] },
  { id: '1634-xor', kind: 'exact', code: SU + "s2 = {(u, 1)}\ns2 = s2 ^ {x}\nprint(len(sorted(s2)))\n", truth: ['ERR:TypeError'] },
  { id: '1634-update', kind: 'exact', code: SU + "s2 = {(u, 1)}\ns2.update({x})\nprint(len(sorted(s2)))\n", truth: ['ERR:TypeError'] },
  { id: '1634-symdiffupd', kind: 'exact', code: SU + "s2 = {(u, 1)}\ns2.symmetric_difference_update({x})\nprint(len(sorted(s2)))\n", truth: ['ERR:TypeError'] },
  { id: '1634-ctl-tuptup', kind: 'undet', code: SU + "s2 = {(u, 1)}\ns2 = s2.union({(x, 1)})\nprint(len(sorted(s2)))\n" },
  { id: '1634-ctl-key', kind: 'exact', code: SU + "s2 = {(u, 1)}\ns2 = s2.union({x})\nprint(len(sorted(s2, key=lambda e: 0)))\n", truth: ['2'] },
];

for (const c of CASES) {
  test('fix171-C ' + c.id, async () => {
    const r = await run(c.code);
    const got = presented(r);
    if (c.kind === 'exact') assert.deepEqual(got, c.truth);
    else assert.ok(got.length && got.every((g) => g.includes('実行時に決まる')), c.id + ': ' + JSON.stringify(got));
  });
}

test('fix171-C 1639-unk-keeps-unsupported', async () => {
  const r = await run("u = int(input())\nprint(u @ 2)\n");
  const got = presented(r);
  assert.ok(got.some((g) => g.includes('未対応')), JSON.stringify(got));
});
