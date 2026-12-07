// 修正バッチ105 クラスタB：C# 家族。
// BPARSER-UC01：三項演算子の真値枝にある nullable キャスト
// （true ? (int?)1 : null）が「三項演算子の ： が必要です」という
// 虚偽原因で停止していた。実 Roslyn csc 8.0.428 はコンパイル可で
// 1 を出力する（モデルは nullable 自体が未対応のため、正しい帰属は
// 他位置と同じ nullable 型の名指し停止）。
// 根因：三項ハンドラがコロントークンを "\u0000" へ隠す変更が例外
// 非安全で、真値枝内の名指し停止が投げられるとコロンが隠れたまま
// 残り、再解析側がコロン不在と誤認していた。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

async function run(id, code) {
  const d = getDefinition(id);
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    error: r.error?.message ?? p?.error?.message ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}
const W = (body) =>
  `using System;\nclass P { static void Main() { ${body} } }`;

test("BPARSER-UC01: 真値枝の nullable キャストは nullable 型として名指される", async () => {
  let r = await run("csharp", W("Console.WriteLine(true ? (int?)1 : null);"));
  assert.match(r.error ?? "", /nullable 型（int\?）/);
  assert.doesNotMatch(r.error ?? "", /三項演算子/);
  r = await run("csharp", W("Console.WriteLine(true ? (int?)1 : 2);"));
  assert.match(r.error ?? "", /nullable 型（int\?）/);
  r = await run("csharp", W("Console.WriteLine(true ? (decimal?)1 : null);"));
  assert.match(r.error ?? "", /nullable 型（decimal\?）/);
  r = await run("csharp", W("Console.WriteLine(true ? (int?)1 + 1 : null);"));
  assert.match(r.error ?? "", /nullable 型（int\?）/);
});

test("BPARSER-UC01: 他位置の nullable 名指しと通常の三項は不変", async () => {
  let r = await run("csharp", W("Console.WriteLine((int?)1);"));
  assert.match(r.error ?? "", /nullable 型（int\?）/);
  r = await run("csharp", W("Console.WriteLine(false ? 1 : (int?)2);"));
  assert.match(r.error ?? "", /nullable 型（int\?）/);
  r = await run("csharp", W("Console.WriteLine(true ? (int)1 : 2);"));
  assert.deepEqual(r.outputs, ["1"]);
  r = await run("csharp", W("Console.WriteLine(true ? 1 : 2);"));
  assert.deepEqual(r.outputs, ["1"]);
});

test("BPARSER-UC01: C／C++ の三項も不変", async () => {
  let r = await run("c", "#include <stdio.h>\nint main(){ printf(\"%d\", 1 ? 2 : 3); return 0; }");
  assert.deepEqual(r.outputs, ["2"]);
  r = await run("cpp", "#include <cstdio>\nint main(){ printf(\"%d\", 0 ? 2 : 3); return 0; }");
  assert.deepEqual(r.outputs, ["3"]);
});
