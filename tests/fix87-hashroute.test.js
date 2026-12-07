import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ87 フィニッシャー：HASH 原子の変換経由（float 経路）の構築重複排除。
// 構築重複排除（cwSameValue 系の構築経路）では、2つの hash 原子キーが
// 衝突するのは「キー値が全ての相関世界で等しい」場合に限る。一部の
// 世界でのみ等しい場合は要素数が世界依存となり未確定に倒す。
// 期待値は実 CPython 3.12.3 実測で確定（世界依存の形は各世界の値を
// 実測し、全世界で一致しないことを確認した上で未確定を期待値とする）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const UNK_OUT = "実行時に決まる：値";
const S = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix87-hashroute float 経路の dict リテラル構築重複排除", async () => {
  assert.equal(await out1(S + "print(len({hash(float(x)): 1, hash(x): 2}))"), "1");
  assert.equal(await out1(S + "print(len({hash(x): 2, hash(float(x)): 1}))"), "1");
  // 後勝ちの値も実 CPython どおり（CPython 実測：どちらの順でも後勝ち）
  assert.equal(await out1(S + "print({hash(x): 2, hash(float(x)): 1}[hash(x)])"), "1");
  assert.equal(await out1(S + "print({hash(float(x)): 1, hash(x): 2}[hash(x)])"), "2");
  // 変数経由でも同じ
  assert.equal(await out1(S + "y = float(x)\nprint(len({hash(y): 1, hash(x): 2}))"), "1");
  // int 経路の dict リテラルも同じ一般則（従来は未接続で 2 だった）
  assert.equal(await out1(S + "print(len({hash(int(x)): 1, hash(x): 2}))"), "1");
  // 三方向の統合
  assert.equal(await out1(S + "print(len({hash(float(x)): 1, hash(x): 2, hash(int(x)): 3}))"), "1");
  assert.equal(await out1(S + "print({hash(float(x)): 1, hash(x): 2, hash(int(x)): 3}[hash(x)])"), "3");
  // キー／値の位置を入れ替えても値側は重複排除に影響しない
  assert.equal(await out1(S + "print(len({hash(x): hash(float(x)), hash(float(x)): hash(x)}))"), "1");
});

test("fix87-hashroute float 経路の他構築表面", async () => {
  assert.equal(await out1(S + "print(len({hash(float(x)), hash(x)}))"), "1");
  assert.equal(await out1(S + "print(len({hash(x), hash(float(x))}))"), "1");
  assert.equal(await out1(S + "print(len(set([hash(float(x)), hash(x)])))"), "1");
  assert.equal(await out1(S + "print(len(set([hash(x), hash(float(x))])))"), "1");
  assert.equal(await out1(S + "print(len(dict.fromkeys([hash(float(x)), hash(x)])))"), "1");
  assert.equal(await out1(S + "print(dict.fromkeys([hash(float(x)), hash(x)], 5)[hash(x)])"), "5");
  assert.equal(await out1(S + "print(len(dict([(hash(float(x)), 1), (hash(x), 2)])))"), "1");
  // 添字代入の二重キー化
  assert.equal(await out1(S + "m = {}\nm[hash(x)] = 1\nm[hash(float(x))] = 2\nprint(len(m))"), "1");
  assert.equal(await out1(S + "m = {}\nm[hash(x)] = 1\nm[hash(float(x))] = 2\nprint(m[hash(x)])"), "2");
  assert.equal(await out1(S + "m = {}\nm[hash(float(x))] = 1\nm[hash(x)] = 2\nprint(len(m))"), "1");
  // update（dict 供給源・ペア列供給源）
  assert.equal(await out1(S + "m = {hash(x): 1}\nm.update({hash(float(x)): 2})\nprint(len(m))"), "1");
  assert.equal(await out1(S + "m = {hash(x): 1}\nm.update({hash(float(x)): 2})\nprint(m[hash(x)])"), "2");
  assert.equal(await out1(S + "m = {hash(x): 1}\nm.update({hash(int(x)): 2})\nprint(len(m))"), "1");
  assert.equal(await out1(S + "d = {hash(float(x)): 1}\nd.update([(hash(x), 2)])\nprint(len(d))"), "1");
  // | と |=
  assert.equal(await out1(S + "print(len({hash(x): 1} | {hash(float(x)): 2}))"), "1");
  assert.equal(await out1(S + "m = {hash(x): 1}\nm |= {hash(float(x)): 2}\nprint(len(m))"), "1");
  assert.equal(await out1(S + "m = {hash(x): 1}\nm |= {hash(float(x)): 2}\nprint(m[hash(x)])"), "2");
  // {**…} 転写経由
  assert.equal(await out1(S + "print(len({**{hash(x): 1}, hash(float(x)): 2}))"), "1");
  // タプル内包原子キー
  assert.equal(await out1(S + "print(len({(hash(float(x)), 1): 'a', (hash(x), 1): 'b'}))"), "1");
  assert.equal(await out1(S + "print(len({(hash(float(x)), 1), (hash(x), 1)}))"), "1");
  assert.equal(await out1(S + "print(len(set([(hash(float(x)), 1), (hash(x), 1)])))"), "1");
  assert.equal(await out1(S + "print(len(dict.fromkeys([(hash(float(x)), 1), (hash(x), 1)])))"), "1");
  // 大きい候補でも数値タワーの等値は保たれる
  assert.equal(await out1("s = {10, 20, 30}\nx = s.pop()\nprint(len({hash(float(x)): 1, hash(x): 2}))"), "1");
});

test("fix87-hashroute bool 経路は未確定（世界依存を確定しない）", async () => {
  // CPython 実測：x=1 の世界では hash(True)=1 と衝突し 1、x=2,3 では 2
  assert.equal(await out1(S + "print(len({hash(x): 1, hash(x > 0): 2}))"), UNK_OUT);
  assert.equal(await out1(S + "print(len({hash(x > 0): 2, hash(x): 1}))"), UNK_OUT);
  assert.equal(await out1(S + "d = {hash(x): 1, hash(x > 0): 2}\nprint(len(d))"), UNK_OUT);
  assert.equal(await out1(S + "print(len({hash(x), hash(x > 0)}))"), UNK_OUT);
  assert.equal(await out1(S + "print(len(set([hash(x), hash(x > 0)])))"), UNK_OUT);
  assert.equal(await out1(S + "print(len(dict.fromkeys([hash(x), hash(x > 0)])))"), UNK_OUT);
  assert.equal(await out1(S + "m = {hash(x): 1}\nm.update({hash(x > 0): 2})\nprint(len(m))"), UNK_OUT);
  assert.equal(await out1(S + "print(len({hash(x): 1} | {hash(x > 0): 2}))"), UNK_OUT);
  assert.equal(await out1(S + "m = {hash(x): 1}\nm |= {hash(x > 0): 2}\nprint(len(m))"), UNK_OUT);
  assert.equal(await out1(S + "print(len({hash(x): 1, hash(x > 0): 2, 5: 3}))"), UNK_OUT);
});

test("fix87-hashroute 原子×具体キーの混在", async () => {
  // 世界依存（x=1 で衝突し 1、それ以外 2）→ 未確定
  assert.equal(await out1(S + "print(len({1: 'a', hash(x): 'b'}))"), UNK_OUT);
  assert.equal(await out1(S + "print(len({hash(x): 'b', 1: 'a'}))"), UNK_OUT);
  assert.equal(await out1(S + "print(len({hash(float(x)): 1, 1: 2}))"), UNK_OUT);
  assert.equal(await out1(S + "print(len({hash(x), 1}))"), UNK_OUT);
  assert.equal(await out1(S + "print(len({hash(float(x)): 1, True: 2}))"), UNK_OUT);
  // 全世界で一致する混在は統合される（hash(x > 0) は常に 1）
  assert.equal(await out1(S + "print(len({1: 'a', hash(x > 0): 'b'}))"), "1");
  assert.equal(await out1(S + "print({1: 'a', hash(x > 0): 'b'}[1])"), "b");
  assert.equal(await out1(S + "print(len({hash(x > 0): 'b', 1: 'a'}))"), "1");
  assert.equal(await out1(S + "print({hash(x > 0): 'b', 1: 'a'}[1])"), "a");
  assert.equal(await out1(S + "print(len({hash(x > 0), 1}))"), "1");
  // |= の原子←具体・具体←原子の世界依存形も未確定
  assert.equal(await out1(S + "m = {hash(x): 1}\nm |= {1: 2}\nprint(len(m))"), UNK_OUT);
  assert.equal(await out1(S + "m = {hash(x): 1}\nm |= {2: 2}\nprint(len(m))"), UNK_OUT);
  assert.equal(await out1(S + "m = {1: 1}\nm |= {hash(x > 0): 2}\nprint(len(m))"), "1");
});

test("fix87-hashroute hash 値の一致だけでは同一視しない（-1/-2）", async () => {
  // 具体キー同士：hash(-1) == hash(-2) == -2 でもキーの値が違うので別キー
  assert.equal(await out1("print(len({-1: 1, -2: 2}))"), "2");
  // 原子同士：hash(-1) と hash(-2) はどちらもハッシュ結果 -2 そのものが
  // キーになるため同一キー（CPython 実測 len 1）
  assert.equal(await out1("print(len({hash(-1): 1, hash(-2): 2}))"), "1");
  // 負数候補の原子は全世界で -2 と一致する（hash(-1) の解決が -2 であること）
  assert.equal(await out1("t = {-1, -2}\nx = t.pop()\nprint(len({hash(x): 1, -2: 2}))"), "1");
  // キーそのものの混在は世界依存（x=-1 で 2、x=-2 で 1）→ 未確定
  assert.equal(await out1("t = {-1, -2}\nx = t.pop()\nprint(len({x: 1, -2: 2}))"), UNK_OUT);
});

test("fix87-hashroute 既存の接続済み表面を壊さない", async () => {
  assert.equal(await out1(S + "d = {hash(x): 'a'}\nprint(d[hash(float(x))])"), "a");
  assert.equal(await out1(S + "print(hash(x) == hash(float(x)))"), "True");
  assert.equal(await out1("print(len({hash(1.0): 1, hash(1): 2}))"), "1");
  assert.equal(await out1(S + "print(len(dict.fromkeys([hash(int(x)), hash(x)])))"), "1");
  assert.equal(await out1(S + "print(len({hash(str(x)): 1, hash(str(x)): 2}))"), "1");
  assert.equal(await out1(S + "print(len({hash(frozenset({x})): 1, hash(frozenset({x})): 2}))"), "1");
  // 二重 pop の相異なる要素は相異なるキー（候補の排他が効く）
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nprint(len({hash(x): 1, hash(y): 2}))"), "2");
  // float 候補集合では int 経路と元のハッシュは別キー（CPython 実測 len 2）
  assert.equal(await out1("s = {1.5, 2.5}\nx = s.pop()\nprint(len({hash(int(x)): 1, hash(x): 2}))"), "2");
});
