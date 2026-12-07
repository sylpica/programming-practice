// 修正バッチ105 クラスタB：cmd 家族。
// G12-2（存続確認）：parser.js の深さ制限ガード（depth > 64）は、
// depth を渡す呼び出しが皆無で到達不能な死ガードだった。CP0 裁定
// （depth 伝播の配線＝意図の実現）に従い、commands() がノードへ
// depth を刻み、エンジンの再分割が同レベル伝播・ブロック本体が
// +1 伝播するよう配線した。cmd /c の子プロセスは新プロセスとして
// 深さをリセットする（従来どおり引数なし）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { commands, block } from "../js/types/cmd/parser.js";

const d = getDefinition("cmd");
async function run(code) {
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    error: r.error?.message ?? p?.error?.message ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}
const nestParen = (n, inner) => "(".repeat(n) + inner + ")".repeat(n);
const nestIf = (n) => {
  let s = "echo leaf";
  for (let i = 0; i < n; i++) s = "if 1==1 (" + s + ")";
  return s;
};

test("G12-2: 70重ブロックは深さ制限で停止する（死ガードの解消）", async () => {
  let r = await run(nestParen(70, "echo deep"));
  assert.match(r.error ?? "", /cmdのブロックが深すぎます/);
  r = await run(nestIf(70));
  assert.match(r.error ?? "", /cmdのブロックが深すぎます/);
});

test("G12-2: 制限内の入れ子と通常形は従来どおり動く", async () => {
  let r = await run(nestParen(60, "echo deep"));
  assert.deepEqual(r.outputs, ["deep"]);
  r = await run(nestIf(60));
  assert.deepEqual(r.outputs, ["leaf"]);
  r = await run("for %%i in (1 2) do (echo %%i)");
  assert.deepEqual(r.outputs, ["1", "2"]);
  r = await run("echo hello");
  assert.deepEqual(r.outputs, ["hello"]);
});

test("G12-2: パーサ単体でも depth が伝播する", () => {
  assert.equal(commands("echo a", 1, false, 64).length, 1);
  assert.throws(() => commands("echo a", 1, false, 65), /深すぎます/);
  const nodes = commands("echo a", 1, false, 3);
  assert.equal(nodes[0].depth, 3);
  const b = block("(echo a)", 1, 7);
  assert.equal(b.nodes[0].depth, 7);
});
