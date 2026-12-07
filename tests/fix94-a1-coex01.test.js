import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ94 クラスタA1：F19-COEX-01（P2・バッチ93回帰）の固定テスト。
// 相関キー x（pop）と素 UNK キー u（入力）を共存させた dict リテラルで
// x==u のキー衝突世界を見落とし確定誤値になっていた（len→2 のみ等）。
// 期待値は実 CPython 3.12.3 の世界列挙（x∈{1,2,3}、u は任意 int）。
// 衝突世界が残る表面は未確定（安全側）が正しく、世界不変の表面は正確定。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const unk = async (code) => {
  const o = await out1(code);
  assert.ok(o.includes("実行時に決まる"), code + " -> " + o);
};
const SU = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const SUW = SU + "w = int(input())\n";

test("fix94-a1 COEX-01 リテラル len/==/get は衝突世界を落とさず未確定", async () => {
  await unk(SU + "print(len({x: 1, u: 2}))");
  await unk(SU + "print(len({u: 2, x: 1}))");
  await unk(SU + "print({x: 'a', u: 'b'} == {u: 'b', x: 'a'})");
  await unk(SU + "print({x: 'a', u: 'b'} != {u: 'b', x: 'a'})");
  await unk(SU + "d = {x: 'a', u: 'b'}\nprint(d.get(x))");
  await unk(SU + "d = {x: 'a', u: 'b'}\nprint(d.get(x, 'z'))");
  await unk(SU + "d = {x: 'a', u: 'b'}\nprint(d[x])");
  await unk(SU + "d = {x: 'a', u: 'b'}\nprint(list(d.values()))");
  await unk(SU + "a = x\nb = u\nd = {a: 'a', b: 'b'}\nprint(len(d))");
});

test("fix94-a1 COEX-01 具体キー混在・複数素UNK・hash原子キー混在も未確定", async () => {
  await unk(SU + "print(len({x: 1, u: 2, 7: 3}))");
  await unk(SU + "print({x: 1, u: 2, 7: 3} == {7: 3, u: 2, x: 1})");
  await unk(SUW + "print(len({x: 1, u: 2, w: 3}))");
  await unk(SUW + "d = {x: 'a', u: 'b', w: 'c'}\nprint(d.get(x))");
  await unk(SU + "print(len({hash(x): 1, u: 2}))");
});

test("fix94-a1 フィニッシャー D1：リテラル自身のキーへの所属と自己等値は全世界で確定 True", async () => {
  /* 検証レーンA1 検出 D1 の固定テスト。キー自身は衝突の有無に
   * かかわらず必ず存在し、自己等値も全世界 True（土台 1b8e2c4 の
   * 確定正解）。順序・位置・not in・別名経由でも同じ */
  assert.equal(await out1(SU + "d = {x: 'a', u: 'b'}\nprint(x in d)"), "True");
  assert.equal(await out1(SU + "d = {x: 'a', u: 'b'}\nprint(u in d)"), "True");
  assert.equal(await out1(SU + "d = {u: 'b', x: 'a'}\nprint(x in d)"), "True");
  assert.equal(await out1(SU + "d = {u: 'b', x: 'a'}\nprint(u in d)"), "True");
  assert.equal(await out1(SU + "d = {x: 'a', u: 'b'}\nprint(x not in d)"), "False");
  assert.equal(await out1(SU + "d = {x: 'a', u: 'b'}\nprint(d == d)"), "True");
  assert.equal(await out1(SU + "d = {x: 'a', u: 'b'}\nprint(d != d)"), "False");
  assert.equal(await out1(SU + "d = {x: 'a', u: 'b'}\ne = d\nprint(d == e)"), "True");
  assert.equal(await out1(SU + "d = {x: 1, u: 2, 7: 3}\nprint(7 in d)"), "True");
  assert.equal(await out1(SU + "d = {x: 1, u: 2, 7: 3}\nprint(x in d)"), "True");
  assert.equal(await out1("u = int(input())\nd = {u: 'a', 5: 'b'}\nprint(5 in d)"), "True");
  assert.equal(await out1("u = int(input())\nd = {u: 'a', 5: 'b'}\nprint(u in d)"), "True");
  /* 隣接する未確定形は未確定のまま（世界依存の針・リテラル外の針） */
  await unk(SU + "d = {x: 'a', u: 'b'}\nprint(5 in d)");
  await unk(SU + "d = {x: 'a', u: 'b'}\nprint(9 in d)");
  await unk(SUW + "d = {x: 'a', u: 'b'}\nprint(w in d)");
  await unk(SU + "d = {1: x, 2: u}\nprint(x in d)");
});

test("fix94-a1 COEX-01 非発火対照の保持（setitem構築・深部タプルキー・派生キー・pop単独）", async () => {
  await unk(SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\nprint(len(d))");
  await unk(SU + "d = {}\nd[x] = 'a'\nd[u] = 'b'\nprint(d.get(x))");
  await unk(SU + "print(len({(x, 1): 'a', (u, 1): 'b'}))");
  await unk(SU + "print(len({float(x): 1, u: 2}))");
  await unk(SU + "print(len({int(x): 1, u: 2}))");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(len({x: 1, 7: 2}))"), "2");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nd = {x: 'a', 7: 'b'}\nprint(d.get(7))"), "b");
  /* 混在形の具体キー引きはスナップショット消費者の作法どおり安全側
   * 未確定（素 UNK のみのスナップショットと同挙動） */
  await unk(SU + "d = {x: 'a', u: 'b', 7: 'c'}\nprint(d.get(7))");
});
