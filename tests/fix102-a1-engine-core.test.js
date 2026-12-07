import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ102 クラスタA1（F26A-FUZZ E1〜E5／R1）: 分割 update 構築に集中した
// エンジンコア欠陥の是正。期待値は実 CPython 3.12.3 の世界列挙
// （x は s={1,2,3} の pop 戻り値で {1,2,3}、u は int(input()) で
// {1,2,3,5,9} の 15 世界）に基づく。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const UNK_MARK = "実行時に決まる：値";
const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const UPD1 = SU + "d={}\nd.update({x: 'a', u: 'b', 5: 'c'})\n";
const UPDT = SU + "d={5: 'c'}\nd.update({x: 'a'})\nd.update({u: 'b'})\n";
const UPDK = SU + "d={}\nd.update({x: 'a'})\nd.update({u: 'b', 5: 'c'})\n";

const definite = async (code, expect) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.equal(r.paths.length, 1, code + " paths=" + r.paths.length);
  assert.equal(outTexts(r).join("\n"), expect, code);
};
const undet = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.ok(outTexts(r).every((t) => t.includes(UNK_MARK)), code + " -> " + JSON.stringify(outTexts(r)));
};
const allKeyError = async (code) => {
  const r = await run(code);
  assert.ok(r.paths.length >= 1, code);
  assert.ok(r.paths.every((p) => p.error), code + " paths=" + JSON.stringify(r.paths.map((p) => p.outputs)));
  assert.ok(errKinds(r).every((e) => e.startsWith("KeyError")), code);
};
const forkValueOrKeyError = async (code, value) => {
  const r = await run(code);
  const texts = outTexts(r);
  assert.ok(texts.includes(value), code + " -> " + JSON.stringify(texts));
  assert.ok(errKinds(r).some((e) => e.startsWith("KeyError")), code + " errs=" + JSON.stringify(errKinds(r)));
};

test("fix102-a1 E3(a) del u／pop u 後の所属は世界依存（確定 True を出さない）", async () => {
  await undet(UPD1 + "del d[u]\nprint(x in d)");
  await undet(UPD1 + "d.pop(u, None)\nprint(x in d)");
  await undet(UPD1 + "del d[u]\nprint(x in d.keys())");
  // 隣接: del d[5]（針と相異なる具体キー）後の所属は確定する
  await definite(UPD1 + "del d[5]\nprint(x in d)", "True");
});

test("fix102-a1 R1 del d[x] 後の確定系列 True／False／False を回復", async () => {
  await definite(UPD1 + "print(x in d)\ndel d[x]\nprint(x in d)\nd.clear()\nprint(x in d)", "True\nFalse\nFalse");
});

test("fix102-a1 E3(b) updT 等値は衝突世界の勝者が入れ替わるため未確定、同順形は確定", async () => {
  await undet(UPDT + "print(d == {x: 'a', u: 'b', 5: 'c'})");
  // 隣接: 単一括 update（同順）の等値は土台でも未確定提示（UNDET-CONST）。
  // 是正で確定誤値・確定 False へ倒れていないことだけを固定する
  await undet(UPD1 + "print(d == {x: 'a', u: 'b', 5: 'c'})");
  // 隣接: overu（d[u]='z' の上書き）は値そのものが全世界で相異なるため確定 False
  await definite(UPDT + "d[u]='z'\nprint(d == {x: 'a', u: 'b', 5: 'c'})", "False");
});

test("fix102-a1 E4 分割 update 担体の delx／popu／clear 後の getitem は全世界 KeyError", async () => {
  await allKeyError(UPDT + "del d[x]\nprint(d[x])");
  await allKeyError(UPDK + "del d[x]\nprint(d[x])");
  await allKeyError(UPDT + "d.pop(u, None)\nprint(d[u])");
  await allKeyError(UPDK + "d.pop(u, None)\nprint(d[u])");
  await allKeyError(UPDT + "d.clear()\nprint(d[u])");
  await allKeyError(UPDK + "d.clear()\nprint(d[u])");
});

test("fix102-a1 E5 delu／popu／delx 後の getitem は成否分岐（値＋KeyError）を提示", async () => {
  await forkValueOrKeyError(UPD1 + "del d[u]\nprint(d[x])", "a");
  await forkValueOrKeyError(UPD1 + "d.pop(u, None)\nprint(d[x])", "a");
  await forkValueOrKeyError(UPDT + "del d[u]\nprint(d[x])", "a");
  await forkValueOrKeyError(UPDK + "d.pop(u, None)\nprint(d[x])", "a");
  // delx 後の getiu は KeyError 世界と成功世界が混在（確定値も全世界エラーも出さない）
  const r = await run(UPDT + "del d[x]\nprint(d[u])");
  assert.ok(errKinds(r).some((e) => e.startsWith("KeyError")));
  assert.ok(!outTexts(r).includes("b") || outTexts(r).some((t) => t.includes(UNK_MARK)));
});

test("fix102-a1 E1 具体値 discard／remove は所属・空性証明を無効化する", async () => {
  await undet(SU + "t={x, u, 9}\nt.discard(9)\nprint(9 in t)");
  await undet(SU + "t=set()\nt.add(x)\nt.add(u)\nt.add(9)\nt.remove(9)\nprint(t == set())");
  await undet(SU + "t=set()\nt.add(x)\nt.add(u)\nt.add(9)\nt.discard(9)\nprint(t == set())");
  // 隣接: 非空が証明できる形の == set() は確定 False のまま
  await definite(SU + "t={x, u, 9}\nt.discard(9)\nprint(t == set())", "False");
  await definite(SU + "t={x, u, 9}\nt.discard(u)\nprint(t == set())", "False");
});

test("fix102-a1 E3(d) 未確定値 discard／remove 後の mem9 は世界依存", async () => {
  await undet(SU + "t={x, u, 9}\nt.discard(u)\nprint(9 in t)");
  await undet(SU + "t=set()\nt.add(x)\nt.add(u)\nt.add(9)\nt.discard(u)\nprint(9 in t)");
  // 隣接: discard(u) 後の sorted は未確定提示（部分確定リストを捏造しない）
  await undet(SU + "t={x, u, 9}\nt.discard(u)\nprint(sorted(t))");
});

test("fix102-a1 E3(e)(f) defaultdict の get(u) と ChainMap の pop u 後の len", async () => {
  const CC = SU + "from collections import ChainMap, OrderedDict, defaultdict\n";
  const r1 = await run(CC + "d=defaultdict(int)\nd.update({x: 1, u: 2, 5: 3})\nprint(d.get(u))");
  assert.deepEqual(errKinds(r1), []);
  assert.ok(!outTexts(r1).includes("2"), JSON.stringify(outTexts(r1)));
  const r2 = await run(CC + "d=defaultdict(int)\nd.update({x: 1, u: 2, 5: 3})\ndel d[x]\nprint(d.get(u))");
  assert.deepEqual(errKinds(r2), []);
  assert.ok(!outTexts(r2).includes("2"), JSON.stringify(outTexts(r2)));
  await undet(CC + "d=ChainMap({}, {5: 'q'})\nd.update({x: 'a', u: 'b'})\nd.pop(u, None)\nprint(len(d))");
  await undet(CC + "d=ChainMap({x: 'a', u: 'b'}, {5: 'q'})\nd.pop(u, None)\nprint(len(d))");
});

test("fix102-a1 E2 分割 update 構築＋refeed 後の getitem に捏造 KeyError が無い", async () => {
  const r1 = await run(UPDT + "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\nprint(d[x])");
  assert.deepEqual(errKinds(r1), [], JSON.stringify(errKinds(r1)));
  const r2 = await run(UPDK + "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\nprint(d[x])");
  assert.deepEqual(errKinds(r2), [], JSON.stringify(errKinds(r2)));
  // 隣接: 単一括 upd1 の refeed は従来どおり（エラー無し）
  const r3 = await run(UPD1 + "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\nprint(d[x])");
  assert.deepEqual(errKinds(r3), [], JSON.stringify(errKinds(r3)));
});
