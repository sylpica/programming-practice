/* 修正バッチ168 RG-1625／H-4866／RG-1626／RG-1627 回帰テスト。
 *
 * RG-1625: 集合であることが確定した未確定値に集合標識が無く、for が
 * 未知イテラブルの回数列挙（0回/1回/2回＋省略）へ落ちて到達不能な基数を
 * 捏造していた（原典 B-2481、リテラル衝突・演算・メソッド・set() 再供給・
 * copy・frozenset の各出口）。中継集合引数の difference_update が未確定
 * 要素を読み飛ばす隣接形も含む。是正は集約口で集合標識を付ける形で、
 * 既に未確定だった値の範囲は広げていない。
 * H-4866: 複数引数破壊メソッドの折り畳みで中間結果が素の未確定値になり、
 * 残り引数の相関要素で実体集合前提の参照に触れて内部エラーになっていた。
 * 入口で実体集合でなければ汎用経路へ落とす。なお複数引数
 * intersection_update の len 等が汎用経路で過確定する喪失残存
 * （レーンA実測の内部エラー由来 LOSS 31 件、例
 * s2.intersection_update({(x, 1)}, {(u, 1)}); print(len(s2)) は提示 0／
 * 真値 0,1）は本バッチの修正範囲外として、ここでは合格形にピンしない。
 * RG-1626: 添字・属性への拡張代入で in-place 演算が成功すると格納し直しを
 * 省略していたため、tuple／mappingproxy／setter の無い property でも沈黙
 * 成功し、setter・__setitem__ が発火しなかった。実 CPython は書き換え残留を
 * 残した上で格納側の例外を出す。所有者式は1回だけ評価する。list slice
 * オブジェクト添字は通常代入自体が未対応のため対象外で、dict ハッシュ計数の
 * 既存の過少計数（読み取り側）もここではピンしない。
 * RG-1627: 破壊4メソッドの集合引数除外（conc9）、担体化した集合への
 * update／add と世界長割れの反復実体化（x_scalar_dup 等）、pop 戻り値との
 * 対を無条件に飛ばす未確定判定（F節）による過確定。精度対照として
 * plain109 の difference_update 分岐提示（真値の全列挙）、相異確定
 * (x, 99)／スカラー x、pop 台帳、具体集合、解決可能な受信者を固定する。
 *
 * 真値 truth は全件、実 CPython 3.12.3 の世界列挙で取得した
 * （x は {1,2,3} の pop 結果、u は定数と外側値を含む10値、s は残余集合。
 * 例外は ERR:種別 に正規化）。kind 'exact' は提示集合と真値の完全一致。
 * kind 'safe' は未確定提示のピンで、文言そのものではなく
 * (1) 具体的に提示された値は全て到達可能（真値の部分集合）であり、
 * (2) 未確定・省略の提示があるか、真値が全て列挙されている
 * ことを要求する。これにより到達不能値の捏造、真値の一部だけの過確定、
 * 虚偽の例外・内部エラーのいずれも失敗になるが、将来の精度回復
 * （未確定から真値の全列挙への改善）は通る。 */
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
  if (r.error) vals.push('TOPERR:' + String(r.error.message || r.error));
  return [...new Set(vals)].sort();
};
const isUndet = (s) => s.includes('実行時に決まる') || s.includes('省略します');

const CASES = [
  {
    "id": "1625-orig-B-2481-iter",
    "group": "RG-1625",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 = s2.intersection({(x, 1), (u, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "1"
    ]
  },
  {
    "id": "1625-orig-copy-route",
    "group": "RG-1625",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\na = {(u, 1)}\ns2 = a.copy()\ns2 = s2.intersection({(x, 1), (u, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "1"
    ]
  },
  {
    "id": "1625-orig-comp-route",
    "group": "RG-1625",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1) for i in range(1)}\ns2 = s2.intersection({(x, 1), (u, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "1"
    ]
  },
  {
    "id": "1625-min-scalar-and",
    "group": "RG-1625",
    "kind": "safe",
    "code": "u = int(input())\ns2 = {u} & {5}\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1625-min-literal",
    "group": "RG-1625",
    "kind": "safe",
    "code": "u = int(input())\ns2 = {(u, 1), (5, 1)}\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "1625-min-method",
    "group": "RG-1625",
    "kind": "safe",
    "code": "u = int(input())\ns2 = {(u, 1)}.intersection({(5, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1625-set-refeed",
    "group": "RG-1625",
    "kind": "safe",
    "code": "u = int(input())\ns2 = set([(u, 1), (5, 1)])\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "1625-frozenset",
    "group": "RG-1625",
    "kind": "safe",
    "code": "u = int(input())\ns2 = frozenset({(u, 1), (5, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "1625-consumer-copyiter",
    "group": "RG-1625",
    "kind": "safe",
    "code": "u = int(input())\ns2 = {(u, 1), (5, 1)}\ns3 = s2.copy()\nc = 0\nfor e in s3:\n    c += 1\nprint(c)\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "1625-consumer-itersum",
    "group": "RG-1625",
    "kind": "safe",
    "code": "u = int(input())\ns2 = {u} & {5}\nc = 0\nfor e in s2:\n    c += 2\nprint(c)\n",
    "truth": [
      "0",
      "2"
    ]
  },
  {
    "id": "1625-consumer-len",
    "group": "RG-1625",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 = s2.intersection({(x, 1), (u, 1)})\nprint(len(s2))\n",
    "truth": [
      "1"
    ]
  },
  {
    "id": "1625-consumer-comp",
    "group": "RG-1625",
    "kind": "safe",
    "code": "u = int(input())\ns2 = {(u, 1), (5, 1)}\nprint(len([e for e in s2]))\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "1625-relay-difference-update",
    "group": "RG-1625",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2.difference_update({x, u})\nprint(len(s2))\n",
    "truth": [
      "0"
    ]
  },
  {
    "id": "1625-prec-concrete-iter",
    "group": "RG-1625",
    "kind": "exact",
    "code": "s2 = {1, 2} & {2, 3}\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "1"
    ]
  },
  {
    "id": "H4866-orig-update-2args",
    "group": "H-4866",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 1)}, {(u, 1)})\nprint(len(s2))\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "H4866-update-3args",
    "group": "H-4866",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 1)}, {(u, 1)}, {(9, 1)})\nprint(len(s2))\n",
    "truth": [
      "2",
      "3"
    ]
  },
  {
    "id": "H4866-copy-route-update",
    "group": "H-4866",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\na = {(u, 1)}\ns2 = a.copy()\ns2.update({(x, 1)}, {(u, 1)})\nprint(len(s2))\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "H4866-difference-update-3args",
    "group": "H-4866",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(x, 1)}, {(u, 1)}, {(9, 1)})\nprint(len(s2))\n",
    "truth": [
      "0"
    ]
  },
  {
    "id": "H4866-update-iter",
    "group": "H-4866",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 1)}, {(u, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "H4866-difference-update-2args",
    "group": "H-4866",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(x, 1)}, {(u, 1)})\nprint(len(s2))\n",
    "truth": [
      "0"
    ]
  },
  {
    "id": "H4866-symmetric-difference-update-2args-arity",
    "group": "H-4866",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.symmetric_difference_update({(x, 1)}, {(u, 1)})\nprint(len(s2))\n",
    "truth": [
      "ERR:TypeError"
    ]
  },
  {
    "id": "H4866-update-sum1",
    "group": "H-4866",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 1)}, {(u, 1)})\nprint(sum(1 for e in s2))\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "H4866-prec-concrete-multi",
    "group": "H-4866",
    "kind": "exact",
    "code": "s2 = {1}\ns2.update({2}, {3}, {3})\nprint(len(s2))\n",
    "truth": [
      "3"
    ]
  },
  {
    "id": "1626-orig-tuple-symbolic",
    "group": "RG-1626",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nbox = ({(u, 1)},)\nbox[0] |= {(x, 1)}\nprint(len(box[0]))\n",
    "truth": [
      "ERR:TypeError"
    ]
  },
  {
    "id": "1626-tuple-set-try-residual",
    "group": "RG-1626",
    "kind": "exact",
    "code": "box = ({1},)\ntry:\n    box[0] |= {2}\n    print('ok', len(box[0]))\nexcept TypeError:\n    print('err', len(box[0]))\n",
    "truth": [
      "err 2"
    ]
  },
  {
    "id": "1626-tuple-list-try-residual",
    "group": "RG-1626",
    "kind": "exact",
    "code": "box = ([1],)\ntry:\n    box[0] += [2]\n    print('ok', box[0])\nexcept TypeError:\n    print('err', box[0])\n",
    "truth": [
      "err [1, 2]"
    ]
  },
  {
    "id": "1626-tuple-plain-error",
    "group": "RG-1626",
    "kind": "exact",
    "code": "box = ({1},)\nbox[0] |= {2}\nprint(len(box[0]))\n",
    "truth": [
      "ERR:TypeError"
    ]
  },
  {
    "id": "1626-mappingproxy-try",
    "group": "RG-1626",
    "kind": "exact",
    "code": "from types import MappingProxyType\nbox = MappingProxyType({'a': {1}})\ntry:\n    box['a'] |= {2}\n    print('ok', len(box['a']))\nexcept TypeError:\n    print('err', len(box['a']))\n",
    "truth": [
      "err 2"
    ]
  },
  {
    "id": "1626-mappingproxy-plain",
    "group": "RG-1626",
    "kind": "exact",
    "code": "from types import MappingProxyType\nbox = MappingProxyType({'a': [1]})\nbox['a'] += [2]\nprint(box['a'])\n",
    "truth": [
      "ERR:TypeError"
    ]
  },
  {
    "id": "1626-property-nosetter",
    "group": "RG-1626",
    "kind": "exact",
    "code": "class C:\n    @property\n    def v(self):\n        return self._v\nc = C()\nc._v = {1}\ntry:\n    c.v |= {2}\n    print('ok', len(c._v))\nexcept AttributeError:\n    print('err', len(c._v))\n",
    "truth": [
      "err 2"
    ]
  },
  {
    "id": "1626-property-setter",
    "group": "RG-1626",
    "kind": "exact",
    "code": "class C:\n    @property\n    def v(self):\n        return self._v\n    @v.setter\n    def v(self, x):\n        self._v = x\n        self.n = self.n + 1\nc = C()\nc.n = 0\nc._v = {1}\nc.v |= {2}\nprint(c.n, len(c.v))\n",
    "truth": [
      "1 2"
    ]
  },
  {
    "id": "1626-concrete-bytearray-slice",
    "group": "RG-1626",
    "kind": "exact",
    "code": "b = bytearray(b'abc')\nb[slice(0, 1)] += b'x'\nprint(bytes(b))\n",
    "truth": [
      "b'axbc'"
    ]
  },
  {
    "id": "1626-concrete-bytearray-slice-step-err",
    "group": "RG-1626",
    "kind": "exact",
    "code": "b = bytearray(b'abcd')\ntry:\n    b[slice(0, 4, 2)] += b'xy'\n    print('ok', bytes(b))\nexcept ValueError:\n    print('err', bytes(b))\n",
    "truth": [
      "err b'abcd'"
    ]
  },
  {
    "id": "1626-normal-list",
    "group": "RG-1626",
    "kind": "exact",
    "code": "box = [{1}]\nbox[0] |= {2}\nprint(len(box[0]))\n",
    "truth": [
      "2"
    ]
  },
  {
    "id": "1626-normal-dict",
    "group": "RG-1626",
    "kind": "exact",
    "code": "box = {'a': [1]}\nbox['a'] += [2]\nprint(box['a'])\n",
    "truth": [
      "[1, 2]"
    ]
  },
  {
    "id": "1626-normal-list-alias",
    "group": "RG-1626",
    "kind": "exact",
    "code": "inner = [1]\nbox = [inner]\nbox[0] += [2]\nprint(inner, box[0] is inner)\n",
    "truth": [
      "[1, 2] True"
    ]
  },
  {
    "id": "1626-count-setter",
    "group": "RG-1626",
    "kind": "exact",
    "code": "class C:\n    def __init__(self): self._v = [1]; self.n = 0\n    @property\n    def v(self): return self._v\n    @v.setter\n    def v(self, x): self.n += 1; self._v = x\nc = C()\nc.v += [2]\nprint(c.n, c.v)\n",
    "truth": [
      "1 [1, 2]"
    ]
  },
  {
    "id": "1626-count-setitem",
    "group": "RG-1626",
    "kind": "exact",
    "code": "class C:\n    def __init__(self): self.d = {0: [1]}; self.n = 0\n    def __getitem__(self, k): return self.d[k]\n    def __setitem__(self, k, x): self.n += 1; self.d[k] = x\nc = C()\nc[0] += [2]\nprint(c.n, c.d[0])\n",
    "truth": [
      "1 [1, 2]"
    ]
  },
  {
    "id": "1626-count-getter",
    "group": "RG-1626",
    "kind": "exact",
    "code": "class C:\n    def __init__(self): self._v = [1]; self.g = 0\n    @property\n    def v(self): self.g += 1; return self._v\n    @v.setter\n    def v(self, x): self._v = x\nc = C()\nc.v += [2]\nprint(c.g, c._v)\n",
    "truth": [
      "1 [1, 2]"
    ]
  },
  {
    "id": "1626-count-attr-owner-once-inplace",
    "group": "RG-1626",
    "kind": "exact",
    "code": "n = [0]\nclass C:\n    def __init__(self): self.v = [1]\nc = C()\ndef f():\n    n[0] += 1\n    return c\nf().v += [2]\nprint(n[0], c.v)\n",
    "truth": [
      "1 [1, 2]"
    ]
  },
  {
    "id": "1626-count-attr-owner-once-noninplace",
    "group": "RG-1626",
    "kind": "exact",
    "code": "n = [0]\nclass C:\n    def __init__(self): self.v = 1\nc = C()\ndef f():\n    n[0] += 1\n    return c\nf().v += 2\nprint(n[0], c.v)\n",
    "truth": [
      "1 3"
    ]
  },
  {
    "id": "1626-count-subscript-owner-once",
    "group": "RG-1626",
    "kind": "exact",
    "code": "n = [0]\nbox = [[1]]\ndef f():\n    n[0] += 1\n    return box\nf()[0] += [2]\nprint(n[0], box)\n",
    "truth": [
      "1 [[1, 2]]"
    ]
  },
  {
    "id": "1626-iadd-returns-other",
    "group": "RG-1626",
    "kind": "exact",
    "code": "class C:\n    def __iadd__(self, o): return [9]\nbox = [C()]\nbox[0] += 1\nprint(box)\n",
    "truth": [
      "[[9]]"
    ]
  },
  {
    "id": "1627-conc9-update-sum1",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(9, 1)})\nprint(sum(1 for e in s2))\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "1627-conc9-ior-sum1",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 |= {(9, 1)}\nprint(sum(1 for e in s2))\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "1627-conc9-intersection-update-len",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(9, 1)})\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-conc9-symmetric-update-sum1",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.symmetric_difference_update({(9, 1)})\nprint(sum(1 for e in s2))\n",
    "truth": [
      "0",
      "2"
    ]
  },
  {
    "id": "1627-conc9-frozenset-difference-update",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {frozenset({u})}\ns2.difference_update({frozenset({9})})\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-conc9-frozenset-isub",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {frozenset({u})}\ns2 -= {frozenset({9})}\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-scalar-dup-update",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {x, x}\ns2.update({(u, 1)})\ns2.update({(x, 1)})\nprint(len(s2))\n",
    "truth": [
      "2",
      "3"
    ]
  },
  {
    "id": "1627-scalar-dup-carrier-union-update",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {x, x}\ns2 = s2 | {(u, 1)}\ns2.update({(x, 1)})\nprint(len(s2))\n",
    "truth": [
      "2",
      "3"
    ]
  },
  {
    "id": "1627-scalar-dup-add",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {x, x}\ns2.update({(u, 1)})\ns2.add((x, 1))\nprint(len(s2))\n",
    "truth": [
      "2",
      "3"
    ]
  },
  {
    "id": "1627-scalar-dup-list-arg",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {x, x}\ns2.update([(u, 1)])\ns2.update([(x, 1)])\nprint(len(s2))\n",
    "truth": [
      "2",
      "3"
    ]
  },
  {
    "id": "1627-carrier-world-length-sum1",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1), (2, 1)}\nprint(sum(1 for e in s2))\n",
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "1627-nest-dup-union-update",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {((x, 1), 2), ((x, 1), 2)}\ns2 = s2 | {(u, 1)}\ns2.update({(x, 1)})\nprint(len(s2))\n",
    "truth": [
      "2",
      "3"
    ]
  },
  {
    "id": "1627-F-4411-intersection",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2.intersection({x})\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-F-difference",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {u}\ns2 = s2.difference({x})\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-F-pop-intersection-u",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {x}\ns2 = s2.intersection({u})\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-F-pop-difference-u",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {x}\ns2 = s2.difference({u})\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-prec-plain109-difference-branch",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(9, 1)})\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-difference-x-safe",
    "group": "RG-1627",
    "kind": "safe",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(x, 1)})\nprint(len(s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-prec-distinct-x99-update",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 99)})\nprint(len(s2))\n",
    "truth": [
      "2"
    ]
  },
  {
    "id": "1627-prec-distinct-x99-intersection",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 99)})\nprint(len(s2))\n",
    "truth": [
      "0"
    ]
  },
  {
    "id": "1627-prec-distinct-shape-add",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.add((x, 99))\nprint(len(s2))\n",
    "truth": [
      "2"
    ]
  },
  {
    "id": "1627-prec-concrete-destructive",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s2 = {1, 2}\ns2.intersection_update({2, 3})\nprint(len(s2))\n",
    "truth": [
      "1"
    ]
  },
  {
    "id": "1627-prec-resolvable-pop",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1)}\ns2.update({(x, 1)})\nprint(len(s2))\n",
    "truth": [
      "1"
    ]
  },
  {
    "id": "1627-prec-plain109-difference-sum1",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(9, 1)})\nprint(sum(1 for e in s2))\n",
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "1627-prec-pop-ledger-intersection",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {x}\ns2 = s2.intersection(s)\nprint(len(s2))\n",
    "truth": [
      "0"
    ]
  },
  {
    "id": "1627-prec-distinct-scalar-x",
    "group": "RG-1627",
    "kind": "exact",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({x})\nprint(len(s2))\n",
    "truth": [
      "2"
    ]
  }
];

for (const c of CASES) {
  test(c.group + ' ' + c.id, async () => {
    const got = presented(await run(c.code));
    const label = c.id + ' の提示 ' + JSON.stringify(got) + '（実 CPython 真値 ' + JSON.stringify(c.truth) + '）';
    assert.ok(got.length > 0, label + ': 提示が空');
    if (c.kind === 'exact') {
      assert.deepEqual(got, c.truth, label);
      return;
    }
    const concrete = got.filter((s) => !isUndet(s));
    for (const v of concrete) {
      assert.ok(c.truth.includes(v), label + ': 到達不能な具体値 ' + JSON.stringify(v) + ' を提示');
    }
    assert.ok(
      got.some(isUndet) || JSON.stringify(concrete) === JSON.stringify(c.truth),
      label + ': 未確定提示も真値の全列挙も無い（過確定）',
    );
  });
}
