/* 修正バッチ165 RG-1623 回帰テスト：解決不能な受信者集合の具体単一世界化。
 * cwSetMethod の BINOPS 経路は、受信者要素の深部に割当て軸を持たない
 * 未確定値（(u, 1) 等）があり世界へ解決できない場合、象徴要素列を
 * そのまま具体的な単一世界として合成していた。解決済み引数要素との
 * 重複排除（eqByVal === true のみ）が噛み合わず、到達不能な基数を捏造
 * （原典 N75S-051：アプリ 3／実 CPython {1, 2}）・過確定していた。
 * 是正：受信者内部の対＋受信者×解決済み引数要素の対に三値関係 'indet'
 * がある場合だけ遮断し、破壊形は毒化・非破壊形は集合標識つき未確定値
 * を返す（汎用経路への落下は intersection_update 等と sum(1 for ...)
 * 消費者が要素列を数えるため不可）。相異確定形（(x, 99)／スカラー x／
 * 空）と解決可能な受信者は従来どおり世界別合成で精度を保つ。
 * 家族全数列挙 4,692 件（実 CPython 3.12.3 世界列挙と照合）：修正前
 * OK 2,001／UNDET-EXTRA 1,452／LOSS 1,107／FAB 12／FAB+LOSS 112／
 * FAB+MISSING-ERR 8 → 修正後 OK 1,845／UNDET-EXTRA 2,725／LOSS 102／
 * FAB 12（反復列挙の別機構）／MISSING-ERR 8（tuple 要素への拡張代入の
 * 別機構）。本機構 FAB 112 件は全て安全側未確定へ。OK 減 156 件のうち
 * 35 件は家族オラクルの定義域に u=99 が無いことによる見かけの OK
 * （拡張真値では修正前が過確定）で、残りは未確定化に伴う精度低下
 * （所属 True・基数上限の False 等）として裁定材料に全件列挙済み。
 * 各ケースの truth は実 CPython 3.12.3 の世界列挙
 * （x∈{1,2,3}、u∈{0,1,2,3,5,9,20,-1,100,99}）で取得。expect が
 * 未確定のケースは安全側ピン（確定誤値化していないことの固定）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outSet = (r) => [...new Set((r.paths || []).map((p) => (p.error ? 'ERR' : (p.outputs || []).filter((o) => o.channel === 'print').map((o) => o.text).join('|'))))].sort();

const CASES = [
  {
    "id": "orig",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1), (x, 1)}\ns2.update({(u, 1)})\ns2.update({(x, 1)})\nprint(len(list(s2)))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "min-fab",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1)}\ns2.update({(u, 1)})\ns2.update({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "min-loss",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "internal-only",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1)}\ns2.update({(u, 1)})\ns2.update({(x, 99)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "2",
      "3"
    ]
  },
  {
    "id": "prec-x99",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 99)})\nprint(len(s2))",
    "expect": [
      "2"
    ],
    "truth": [
      "2"
    ]
  },
  {
    "id": "prec-scalarx",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({x})\nprint(len(s2))",
    "expect": [
      "2"
    ],
    "truth": [
      "2"
    ]
  },
  {
    "id": "prec-empty",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update(set())\nprint(len(s2))",
    "expect": [
      "1"
    ],
    "truth": [
      "1"
    ]
  },
  {
    "id": "inter-m",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 = s2.intersection({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "diff-m",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 = s2.difference({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "sym-m",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 = s2.symmetric_difference({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "0",
      "2"
    ]
  },
  {
    "id": "union-m",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 = s2.union({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "inter-upd",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.intersection_update({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "diff-upd",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.difference_update({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "sym-upd",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.symmetric_difference_update({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "0",
      "2"
    ]
  },
  {
    "id": "isub",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 -= {(x, 1)}\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "0",
      "1"
    ]
  },
  {
    "id": "ior",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1)}\ns2 |= {(u, 1)}\ns2 |= {(x, 1)}\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "frozen-union",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = frozenset({(u, 1)})\ns2 = s2.union({(x, 1)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "list-arg",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update([(x, 1)])\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "nested",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {((u, 1), 2)}\ns2.update({((x, 1), 2)})\nprint(len(s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "prec-resolvable",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1)}\ns2.update({(x, 1)})\nprint(len(s2))",
    "expect": [
      "1"
    ],
    "truth": [
      "1"
    ]
  },
  {
    "id": "prec-resolvable2",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(x, 1), (9, 1)}\ns2.update({(x, 99)})\nprint(len(s2))",
    "expect": [
      "3"
    ],
    "truth": [
      "3"
    ]
  },
  {
    "id": "sum1",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 1)})\nprint(sum(1 for e in s2))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "iter",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2.update({(x, 1)})\nc = 0\nfor e in s2:\n    c += 1\nprint(c)",
    "expect": [
      "実行時に決まる：実行時の繰り返し"
    ],
    "truth": [
      "1",
      "2"
    ]
  },
  {
    "id": "prec-inter-x99",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 = s2.intersection({(x, 99)})\nprint(len(s2))",
    "expect": [
      "0"
    ],
    "truth": [
      "0"
    ]
  },
  {
    "id": "prec-diff-x99",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\ns2 = s2.difference({(x, 99)})\nprint(len(s2))",
    "expect": [
      "1"
    ],
    "truth": [
      "1"
    ]
  },
  {
    "id": "alias",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\ns2 = {(u, 1)}\nt = s2\ns2.update({(x, 1)})\nprint(len(t))",
    "expect": [
      "実行時に決まる：値"
    ],
    "truth": [
      "1",
      "2"
    ]
  }
];

for (const c of CASES) {
  test('RG-1623 ' + c.id, async () => {
    const r = await run(c.code);
    assert.deepEqual(outSet(r), c.expect, c.id + ' の提示値集合（真値 ' + JSON.stringify(c.truth) + '）');
  });
}
