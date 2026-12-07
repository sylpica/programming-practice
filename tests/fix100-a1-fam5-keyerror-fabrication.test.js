import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 家族5（F24-KEY-R2／FUZZ-R5）: __cwDicts 世界列への
// 添字引きで、針が格納キー本人（同一オブジェクト）の場合に getamb99 の
// 成否分岐が無条件に発火し、存在しない KeyError パスを捏造していた。
// 是正は cwIdentityHit100 ガード（全世界に同一性エントリがあり削除曖昧
// 記録が絡まない場合に分岐せず候補値で返す）。
// 期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の pop 戻り値、
// u は int(input())）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const PRE = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);

test("F24-KEY-R2 G-setitem-q5-getu: 格納キー本人の引きに KeyError パスを捏造しない", async () => {
  const r = await run(PRE + "d={}\nd[x]='a'\nd[u]='b'\nprint(d[u])");
  assert.deepEqual(errKinds(r), []);
  assert.deepEqual(texts(r), ["b"]); // u のエントリは後勝ちで全世界 b
});

test("F24-KEY-R2 G-update-q5-getu: update 構築でも捏造しない", async () => {
  const r = await run(PRE + "d={x: 'a'}\nd.update({u: 'b'})\nprint(d[u])");
  assert.deepEqual(errKinds(r), []);
  assert.deepEqual(texts(r), ["b"]);
});

test("F24-KEY-R2 G-setdefault-q5-getu: setdefault 構築でも KeyError パスなし", async () => {
  const r = await run(PRE + "d={x: 'a'}\nd.setdefault(u, 'b')\nprint(d[u])");
  assert.deepEqual(errKinds(r), []); // 値は {a,b} で世界依存のため未確定でよい
});

test("捏造方向の対照: 本物の成否分岐（不在キー 7）は列挙が残る", async () => {
  const r = await run(PRE + "d={}\nd[x]='a'\nd[u]='b'\nprint(d[7])");
  assert.ok(errKinds(r).includes("KeyError"), JSON.stringify(errKinds(r)));
  assert.ok(texts(r).length >= 1);
});

test(".get は元来エラーにならない（捏造も喪失もない）", async () => {
  const r = await run(PRE + "d={}\nd[x]='a'\nd[u]='b'\nprint(d.get(u))");
  assert.deepEqual(errKinds(r), []);
});
