import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族1: KeyError／ValueError 世界の評価点提示
// （F22-FUZZ-01／02／05／06／07）。構築経路ではなく getitem／del／get／
// remove／index の評価点の機構で是正する。期待値は実 CPython 3.12.3 の
// 世界列挙（x は s={1,2,3} の pop 戻り値、u は int(input()) ∈ {1,2,3,5,9}）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
// エラー世界と成功世界の両方がパスとして提示されること
const forks = async (code, kind) => {
  const r = await run(code);
  assert.ok(errKinds(r).includes(kind), code + " -> errors: " + errKinds(r).join(","));
  assert.ok(outTexts(r).length >= 1, code + " -> no success path");
};
// エラーが（確定として）提示されること
const errorsWith = async (code, kind) => {
  const r = await run(code);
  assert.ok(errKinds(r).includes(kind), code + " -> errors: " + errKinds(r).join(","));
};
// 単一パスで確定値が返ること（隣接未確定形の誤値化チェック用）
const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code);
  assert.equal(outTexts(r).join("\n"), expect, code);
};
// 単一パスで未確定のまま（誤値化していないこと）
const staysUnk = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), code + " -> " + outTexts(r).join("/"));
};

const S = "s = {1, 2, 3}\nx = s.pop()\n";
const SU = S + "u = int(input())\n";

test("fix98-a1 FUZZ-01 内包構築の KeyError 世界（素 UNK キー）", async () => {
  await forks(SU + "d = {k: 'v' for k in [u]}\nprint(d[7])", "KeyError");
  await staysUnk(SU + "d = {k: 'v' for k in [u, 7]}\nprint(len(d))");
  await definite(SU + "d = {u: 'b', 7: 'c'}\nprint(d[7])", "c"); // 具体キー 7 が後勝ちで全世界 'c'
});

test("fix98-a1 FUZZ-02 dict()／setdefault／リテラルの KeyError 世界", async () => {
  await errorsWith(S + "d = dict([(x, 'a'), (5, 'b')])\nprint(d[7])", "KeyError");
  await errorsWith(S + "d = {}\nd.setdefault(x, 'a')\nd.setdefault(5, 'b')\nprint(d[7])", "KeyError");
  await errorsWith(S + "d = {x: 'a', 5: 'b'}\nprint(d[7])", "KeyError");
  await forks(SU + "d = {}\nd.setdefault(u, 'a')\nprint(d[5])", "KeyError"); // u==5 世界でのみ成功
  await definite(S + "d = {x: 'a', 5: 'b'}\nprint(d[5])", "b");
});

test("fix98-a1 FUZZ-05 del→getitem 連鎖と二重 del", async () => {
  await forks(SU + "d = {5: 'a', u: 'b'}\ndel d[u]\nprint(d[5])", "KeyError");
  const r = await run(SU + "d = {x: 'a', u: 'b'}\ndel d[5]\ndel d[5]\nprint(len(d))");
  assert.ok(errKinds(r).includes("KeyError"), "double del must present KeyError world");
});

test("fix98-a1 FUZZ-06 set.remove／list・tuple.index のエラー世界", async () => {
  await forks(SU + "st = {x, u}\nst.remove(5)\nprint(len(st))", "KeyError");
  await forks(SU + "print([u, u, x].index(5))", "ValueError");
  await forks(SU + "print((u, u, x).index(5))", "ValueError");
  await staysUnk(SU + "print([u, 5].index(5))"); // u==5 世界で 0、他は 1（成功は全世界共通、ValueError 世界なし）
  await definite(SU + "print([5, u].index(5))", "0");
});

test("fix98-a1 FUZZ-07 未知キー上書き後の get と items 所属", async () => {
  // d = {u:'b', x:'a'}; d[u]='z' の後 d.get(x) は {a, z} で確定しない
  await staysUnk(SU + "d = {u: 'b', x: 'a'}\nd[u] = 'z'\nprint(d.get(x))");
  await staysUnk(SU + "d = {x: 'a', u: 'b'}\nd[x] = 'z'\nprint(d.get(u))");
  await staysUnk(SU + "d = {}\nd[u] = 'b'\nd[x] = 'a'\nd[u] = 'z'\nprint(d.get(x))");
  // items 所属: (x, 'a') in d.items() は u==x 世界で落ちるため確定 False にしない
  const r = await run(SU + "d = {x: 'a', u: 'b'}\nprint((x, 'a') in d.items())");
  assert.ok(!outTexts(r).includes("False") || outTexts(r).some((t) => t.includes("実行時に決まる")), "items membership must not be definite False: " + outTexts(r).join("/"));
});

test("fix98-a1 隣接確定形の保持（未確定→誤値化チェック）", async () => {
  await definite(S + "d = {x: 'a', 5: 'b'}\nprint(d.get(5))", "b");
  await definite(S + "d = {x: 'a', 5: 'b'}\nprint(d.get(9))", "None");
});

test("fix98-a1 get の確定形", async () => {
  await definite(S + "d = {x: 'a', 5: 'b'}\nprint(d.get(x))", "a");
  await definite(SU + "d = {u: 'b', 5: 'a'}\nprint(d[5])", "a"); // 5 は u の後勝ちでも常に 'a'
  await staysUnk(SU + "d = {5: 'a', u: 'b'}\nprint(d[5])"); // u==5 世界では 'b' が上書きする
});
