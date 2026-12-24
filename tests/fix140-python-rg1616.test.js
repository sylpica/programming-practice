/* 修正バッチ140 RG-1616 回帰テスト：重複キー dict リテラル＋具体キー pop／del 後の
 * 記号キー値漏れ。スナップショット dict への具体キー pop／del で、削除キーと衝突しうる
 * 記号キーエントリが残るのに削除記録（__delKeys98）が残らない経路があり、後段の添字引きが
 * 「削除キー＝記号キーの世界では記号キーエントリも一緒に消えている」ことを知らず、
 * 実在しない値（'a' 等）を到達可能な出力として提示していた（捏造方向）。
 * 捏造が表面化するのは、記号キーの取りうる値がケース内の具体 pop／del キーと一致する場合
 * （実測：x=2 の pop(2)／del d[2] 形 11件、x=5 の pop(5,'D') 形 10件。x=1,3,9 は不一致のため不発）。
 * 期待値はすべて実 CPython 3.12.3 の世界列挙（残る未知変数の全世界）で取得（レーンA の新規実走）。
 * 修正前（6972aa5f 系）：FAB 21件。修正後：全件オラクル完全一致。
 * 対照群は同一元ケースの CLEAN 変種（他固定値・ufix 側）で、修正前後ともオラクル一致を固定する。
 * 波及確認として resid95（両未知）の 'D' 世界回復2件と、安全側の精度低下1件
 * （L6-C3-O6：具体 '1' が未確定表示へ。誤値ではない）も固定する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outSet = (r) => [...new Set((r.paths || []).flatMap((p) => (p.outputs || []).filter((o) => o.channel === 'print').map((o) => o.text)))].sort();

const FAB = [
  { id: "L1-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L2-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L3-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L4-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L5-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L6-C1-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L6-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L6-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L8-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L9-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L10-C3-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L1-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L2-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L3-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L4-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L5-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L6-C2-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\nd.pop(5, 'D')\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L6-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L8-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L9-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L10-C4-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
];

const CONTROLS = [
  { id: "L1-C3-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C3-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C4-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C4-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L1-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L2-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L2-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L2-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L2-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L2-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L2-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L2-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, x: 'b', u: 'a'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L3-C3-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C3-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C3-O5@X1", code: "s = {1, 2, 3}\nx = 1\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["b"] },
  { id: "L3-C3-O5@X3", code: "s = {1, 2, 3}\nx = 3\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["b"] },
  { id: "L3-C4-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C4-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L3-C4-O5@X1", code: "s = {1, 2, 3}\nx = 1\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["b"] },
  { id: "L3-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L3-C4-O5@X3", code: "s = {1, 2, 3}\nx = 3\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["b"] },
  { id: "L4-C3-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C3-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C4-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C4-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L4-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', u: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L5-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L5-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L5-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L5-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L5-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L5-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L5-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b', u: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L6-C1-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C1-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C1-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C1-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C1-O5@X3", code: "s = {1, 2, 3}\nx = 3\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C2-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {1: 10, u: 'a', 1: 'b'}\nd.pop(5, 'D')\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C2-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {1: 10, u: 'a', 1: 'b'}\nd.pop(5, 'D')\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C2-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {1: 10, u: 'a', 1: 'b'}\nd.pop(5, 'D')\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C2-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\nd.pop(5, 'D')\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C2-O5@X3", code: "s = {1, 2, 3}\nx = 3\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\nd.pop(5, 'D')\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C3-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C3-O5@X3", code: "s = {1, 2, 3}\nx = 3\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C4-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L6-C4-O5@X3", code: "s = {1, 2, 3}\nx = 3\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L8-C3-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C3-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C4-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C4-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["20", "E"] },
  { id: "L8-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', x: 'b', x: 20}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L9-C3-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C3-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C3-O5@X1", code: "s = {1, 2, 3}\nx = 1\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["c"] },
  { id: "L9-C3-O5@X3", code: "s = {1, 2, 3}\nx = 3\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["c"] },
  { id: "L9-C4-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C4-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "c"] },
  { id: "L9-C4-O5@X1", code: "s = {1, 2, 3}\nx = 1\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["c"] },
  { id: "L9-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L9-C4-O5@X3", code: "s = {1, 2, 3}\nx = 3\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["c"] },
  { id: "L10-C3-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C3-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C3-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C3-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C3-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C4-O5@U1", code: "s = {1, 2, 3}\nx = s.pop()\nu = 1\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C4-O5@U2", code: "s = {1, 2, 3}\nx = s.pop()\nu = 2\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C4-O5@U3", code: "s = {1, 2, 3}\nx = s.pop()\nu = 3\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C4-O5@U5", code: "s = {1, 2, 3}\nx = s.pop()\nu = 5\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C4-O5@U9", code: "s = {1, 2, 3}\nx = s.pop()\nu = 9\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "b"] },
  { id: "L10-C4-O5@X2", code: "s = {1, 2, 3}\nx = 2\ns = s - {x}\nu = int(input())\nd = {x: 10, u: 'a', 2: 'c', x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E"] },
  { id: "L3-C3-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["b"] },
  { id: "L3-C3-O5@X9", code: "s = {1, 2, 3}\nx = 9\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["b"] },
  { id: "L3-C4-O5@X9", code: "s = {1, 2, 3}\nx = 9\ns = s - {x}\nu = int(input())\nd = {u: 'a', x: 10, x: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["b"] },
  { id: "L6-C1-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C1-O5@X9", code: "s = {1, 2, 3}\nx = 9\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C2-O5@X9", code: "s = {1, 2, 3}\nx = 9\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\nd.pop(5, 'D')\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C3-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C3-O5@X9", code: "s = {1, 2, 3}\nx = 9\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L6-C4-O5@X9", code: "s = {1, 2, 3}\nx = 9\ns = s - {x}\nu = int(input())\nd = {1: 10, u: 'a', 1: 'b'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["E", "a"] },
  { id: "L9-C3-O5@X5", code: "s = {1, 2, 3}\nx = 5\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["c"] },
  { id: "L9-C3-O5@X9", code: "s = {1, 2, 3}\nx = 9\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["c"] },
  { id: "L9-C4-O5@X9", code: "s = {1, 2, 3}\nx = 9\ns = s - {x}\nu = int(input())\nd = {u: 'a', u: 'b', x: 10, x: 'c'}\ntry:\n    del d[2]\nexcept KeyError:\n    pass\nd.pop(5, 'D')\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\ntry:\n    print(d[x])\nexcept KeyError:\n    print('E')", expect: ["c"] },
];

test('RG-1616: FAB 21件が全件オラクル完全一致（捏造値の提示なし）', async () => {
  for (const c of FAB) {
    const r = await run(c.code);
    assert.deepEqual(outSet(r), c.expect, c.id);
  }
});

test('RG-1616: 対照群（同一元ケースの CLEAN 変種）はオラクル一致を保持', async () => {
  for (const c of CONTROLS) {
    const r = await run(c.code);
    assert.deepEqual(outSet(r), c.expect, c.id);
  }
});

const PRE2 = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const RESID = [
  { id: "L1-C3-O1", code: "d = {x: 10, u: 'a', x: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(d.pop(x, 'D'))", expect: ["D", "b"] },
  { id: "L6-C0-O9", code: "d = {1: 10, u: 'a', 1: 'b'}\nr = d.pop(x, 'D')\nprint(d.pop(u, 'D'))", expect: ["D", "a", "b"] },
  { id: "L6-C3-O6", code: "d = {1: 10, u: 'a', 1: 'b'}\ntry:\n    d.pop(2)\nexcept KeyError:\n    pass\nprint(len(d))", expect: ["実行時に決まる：値"] },
];

test('RG-1616 波及確認: resid95 の D 世界回復と安全側精度低下（L6-C3-O6）', async () => {
  for (const c of RESID) {
    const r = await run(PRE2 + c.code);
    assert.deepEqual(outSet(r), c.expect, c.id);
  }
});
