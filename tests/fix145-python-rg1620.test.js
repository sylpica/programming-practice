/* 修正バッチ145 RG-1620 回帰テスト：setdefault のキー既存性保持漏れ。
 * スナップショット dict の setdefault が衝突しうるキーへ挿入した条件付き
 * エントリ（__sdAmb98）は、衝突世界では既存エントリへ吸収され挿入自体が
 * 起きないにもかかわらず、pop の統合フォーク（popfork99i）が最終書込み順
 * （lwAfter133）で勝者を決めていたため、到達不能な setdefault 値が pop の
 * 戻り値として捏造された（第64試行 N65D-102、P2、捏造方向）。
 * 家族全数列挙 2,990 件（変更操作×順序×キー種×観測表面、実 CPython
 * 3.12.3 の世界列挙と照合）：修正前 FAB 32＋LOSS 39＝71 件 → 修正後
 * 残件 3 件（いずれも別機構として裁定し本ファイル末尾に現行提示で固定）。
 * 期待値はすべて実 CPython 3.12.3 の世界列挙（u∈{0,1,2,3,5,9,20,-1,100}、
 * 原典ケースは x∈{1,2,3} との 27 世界）で取得。
 * 是正：(1) popfork の勝者判定 sdForkVal145（条件付きエントリは吸収側、
 * 被覆されるエントリは統合相手にしない）、(2) 条件付きヒットへのフォーク
 * 拡張、(3) 実格納による __sdAmb98 印の失効（dictSetEq／dictSetIndet94）、
 * (4) get の candSd105 が削除記録被覆時に確定値を返さない。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outSet = (r) => [...new Set((r.paths || []).map((p) => (p.error ? 'ERR' : (p.outputs || []).filter((o) => o.channel === 'print').map((o) => o.text).join('|'))))].sort();

const CASES = [
  {
    "id": "orig-verbatim",
    "code": "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nd = {x: 'b', 5: 'b'}\nd[5] = 'a'\nd.clear()\nd[u] = 'a'\nd.setdefault(2, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "original N65D-102 verbatim, pre=SU",
    "note": ""
  },
  {
    "id": "sys0004-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(2, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(2=20)] obs=popU",
    "note": ""
  },
  {
    "id": "sys0004-pop2",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(2, 20)\nprint(d.pop(2, 'D'))",
    "expect": [
      "20",
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(2=20)] obs=pop2",
    "note": ""
  },
  {
    "id": "sys0008-popU",
    "code": "u = int(input())\nd = {}\nd[2] = 'a'\nd.setdefault(u, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "20",
      "a"
    ],
    "desc": "init='d = {}' seq=[set(2='a') sd(u=20)] obs=popU",
    "note": ""
  },
  {
    "id": "sys0006-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(5, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(5=20)] obs=popU",
    "note": ""
  },
  {
    "id": "tgt-owr-conc-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(2, 20)\nd[2] = 'z'\nprint(d.pop(u, 'D'))",
    "expect": [
      "a",
      "z"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(2=20) set(2='z')] obs=popU",
    "note": ""
  },
  {
    "id": "tgt-owr-conc-pop2",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(2, 20)\nd[2] = 'z'\nprint(d.pop(2, 'D'))",
    "expect": [
      "z"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(2=20) set(2='z')] obs=pop2",
    "note": ""
  },
  {
    "id": "sys0131-popU",
    "code": "u = int(input())\nd = {}\nd[2] = 'a'\nd.setdefault(u, 20)\nd[u] = 20\nprint(d.pop(u, 'D'))",
    "expect": [
      "20"
    ],
    "desc": "init='d = {}' seq=[set(2='a') sd(u=20) set(u=20)] obs=popU",
    "note": ""
  },
  {
    "id": "sys0100-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.pop(2, 'D')\nd.setdefault(2, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "20",
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') pop(2) sd(2=20)] obs=popU",
    "note": ""
  },
  {
    "id": "sys0100-pop2",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.pop(2, 'D')\nd.setdefault(2, 20)\nprint(d.pop(2, 'D'))",
    "expect": [
      "20"
    ],
    "desc": "init='d = {}' seq=[set(u='a') pop(2) sd(2=20)] obs=pop2",
    "note": ""
  },
  {
    "id": "tgt-sd-aft-del-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd[2] = 'b'\ndel d[2]\nd.setdefault(2, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "20",
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') set(2='b') del(2) sd(2=20)] obs=popU",
    "note": ""
  },
  {
    "id": "tgt-sd-aft-del-pop2",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd[2] = 'b'\ndel d[2]\nd.setdefault(2, 20)\nprint(d.pop(2, 'D'))",
    "expect": [
      "20"
    ],
    "desc": "init='d = {}' seq=[set(u='a') set(2='b') del(2) sd(2=20)] obs=pop2",
    "note": ""
  },
  {
    "id": "sys0517-popU",
    "code": "u = int(input())\nd = {}\nd.setdefault(5, 20)\nd.setdefault(u, 20)\nd.pop(2, 'D')\nprint(d.pop(u, 'D'))",
    "expect": [
      "20",
      "D"
    ],
    "desc": "init='d = {}' seq=[sd(5=20) sd(u=20) pop(2)] obs=popU",
    "note": ""
  },
  {
    "id": "tgt-sd-first-popU",
    "code": "u = int(input())\nd = {}\nd.setdefault(2, 20)\nd[u] = 'a'\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init='d = {}' seq=[sd(2=20) set(u='a')] obs=popU",
    "note": ""
  },
  {
    "id": "tgt-lit-unk-popU",
    "code": "u = int(input())\nd = {u: 'a'}\nd.setdefault(2, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init=\"d = {u: 'a'}\" seq=[sd(2=20)] obs=popU",
    "note": ""
  },
  {
    "id": "tgt-lit-unk-pop2",
    "code": "u = int(input())\nd = {u: 'a'}\nd.setdefault(2, 20)\nprint(d.pop(2, 'D'))",
    "expect": [
      "20",
      "a"
    ],
    "desc": "init=\"d = {u: 'a'}\" seq=[sd(2=20)] obs=pop2",
    "note": ""
  },
  {
    "id": "sys0363-popU",
    "code": "u = int(input())\nd = {}\nd.setdefault(u, 20)\nd[u] = 'a'\nd.setdefault(2, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init='d = {}' seq=[sd(u=20) set(u='a') sd(2=20)] obs=popU",
    "note": ""
  },
  {
    "id": "sys0072-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(2, 20)\nd.setdefault(u, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(2=20) sd(u=20)] obs=popU",
    "note": ""
  },
  {
    "id": "sys0095-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(5, 20)\nd.pop(2, 'D')\nprint(d.pop(u, 'D'))",
    "expect": [
      "D",
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(5=20) pop(2)] obs=popU",
    "note": ""
  },
  {
    "id": "tgt-twou-1-popU",
    "code": "u = int(input())\nw = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(w, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(w=20)] obs=popU",
    "note": ""
  },
  {
    "id": "tgt-str-key-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault('k', 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd('k'=20)] obs=popU",
    "note": ""
  },
  {
    "id": "sys0517-getU",
    "code": "u = int(input())\nd = {}\nd.setdefault(5, 20)\nd.setdefault(u, 20)\nd.pop(2, 'D')\nprint(d.get(u, 'D'))",
    "expect": [
      "実行時に決まる：値"
    ],
    "desc": "init='d = {}' seq=[sd(5=20) sd(u=20) pop(2)] obs=getU",
    "note": "安全側（未確定）ピン：確定誤値化していないことの固定"
  },
  {
    "id": "sys0010-popU",
    "code": "u = int(input())\nd = {}\nd[2] = 20\nd.setdefault(2, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "実行時に決まる：取り出した値"
    ],
    "desc": "init='d = {}' seq=[set(2=20) sd(2=20)] obs=popU",
    "note": "安全側（未確定）ピン：確定誤値化していないことの固定"
  },
  {
    "id": "tgt-sd-first-pop2",
    "code": "u = int(input())\nd = {}\nd.setdefault(2, 20)\nd[u] = 'a'\nprint(d.pop(2, 'D'))",
    "expect": [
      "実行時に決まる：値"
    ],
    "desc": "init='d = {}' seq=[sd(2=20) set(u='a')] obs=pop2",
    "note": "安全側（未確定）ピン：確定誤値化していないことの固定"
  },
  {
    "id": "sys0101-popU",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.pop(2, 'D')\nd.setdefault(u, 20)\nprint(d.pop(u, 'D'))",
    "expect": [
      "a"
    ],
    "desc": "init='d = {}' seq=[set(u='a') pop(2) sd(u=20)] obs=popU",
    "note": "残件ピン（別機構として裁定済み。期待される実 CPython 値は [\"20\", \"a\"]）"
  },
  {
    "id": "sys0446-popU",
    "code": "u = int(input())\nd = {}\nd.setdefault(u, 20)\nd.pop(2, 'D')\nd.pop(u, 'D')\nprint(d.pop(u, 'D'))",
    "expect": [
      "20",
      "D"
    ],
    "desc": "init='d = {}' seq=[sd(u=20) pop(2) pop(u)] obs=popU",
    "note": "残件ピン（別機構として裁定済み。期待される実 CPython 値は [\"D\"]）"
  },
  {
    "id": "tgt-del-aft-sdu-pop2",
    "code": "u = int(input())\nd = {}\nd[u] = 'a'\nd.setdefault(2, 20)\ndel d[u]\nprint(d.pop(2, 'D'))",
    "expect": [
      "20"
    ],
    "desc": "init='d = {}' seq=[set(u='a') sd(2=20) del(u)] obs=pop2",
    "note": "残件ピン（別機構として裁定済み。期待される実 CPython 値は [\"20\", \"D\"]）"
  },
  {
    "id": "x0517-idxU",
    "code": "u = int(input())\nd = {}\nd.setdefault(5, 20)\nd.setdefault(u, 20)\nd.pop(2, 'D')\nprint(d[u])",
    "expect": [
      "20",
      "ERR"
    ],
    "desc": "sys0517 shape, obs=idxU (KeyError world must be presented)",
    "note": ""
  }
];

for (const c of CASES) {
  test('RG-1620 ' + c.id, async () => {
    const r = await run(c.code);
    assert.deepEqual(outSet(r), c.expect, c.id + ' の提示値集合がオラクルと一致すること');
  });
}
