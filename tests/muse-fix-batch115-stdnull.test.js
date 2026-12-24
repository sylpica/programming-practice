// 修正バッチ115・レーン stdnull：STDNULL-SPACE-01（RG-1557 提案分）の回帰テスト。
// 欠陥（第40試行 §2-6）：C++ モードで std::NULL のトークン間に空白類を
// 挿入した形が RG-666 の名指し停止（「std::NULL は未対応です」）を
// すり抜け、nullptr と等しい値として黙って評価されていた。
// 実 C++ では空白はトークン区切りに影響せず全形が std::NULL そのもので
// ill-formed（g++ 13.3.0 -fsyntax-only で 39形＝空白13種×位置3種が
// 全件 error になることを独立経路で実測）。
// 是正：変換層（js/core/c-family.js）の名指し停止判定を、
// `::` 後方のトークン区切り（C++ 空白6種＋コメント）を読み飛ばす
// 空白非依存の照合にした（cpp 限定は維持）。
// 本テストは「空白種×挿入位置×出現表面×モード」の全組み合わせで
// 名指し停止を確認し、C モードの従来挙動と過剰発火なしも対照する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine } from "../js/types/c/advanced-engine.js";
applyAdvancedEngine(getDefinition("c"));

const errs = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outs = (r) => (r.paths || []).map((p) => p.outputs.map((o) => o.text).join(""));
const isNamedStop = (r) =>
  errs(r).some((e) => e.includes("std::NULL") && e.includes("未対応"));

const WS = [
  ["none", ""],
  ["sp", " "],
  ["tab", "\t"],
  ["nl", "\n"],
  ["cr", "\r"],
  ["vt", "\v"],
  ["ff", "\f"],
  ["multi-sp", "   "],
  ["mixed", " \t\r\n "],
  ["crlf", "\r\n"],
  ["blockcomment", "/*c*/"],
  ["blockcomment-sp", " /* c */ "],
  ["linecomment", "//c\n"],
];
const POS = [
  ["A-std-colon", (w) => `std${w}::NULL`],
  ["B-colon-null", (w) => `std::${w}NULL`],
  ["C-both", (w) => `std${w}::${w}NULL`],
];
const SURF_CPP = [
  ["cout", (x) => `std::cout << ${x};`],
  ["assign", (x) => `int* p = ${x}; std::cout << (p == nullptr);`],
  ["compare", (x) => `int* p = nullptr; std::cout << (p == ${x});`],
  ["return", (x) => `std::cout << 1; return (${x} == nullptr) ? 0 : 1;`],
  ["funcarg", (x) => `auto pr = std::make_pair(${x}, 1); std::cout << (pr.first == nullptr);`],
  ["brace-init", (x) => `int* p{${x}}; std::cout << (p == nullptr);`],
  ["condition", (x) => `int* p = ${x}; if (p == nullptr) std::cout << 7; else std::cout << 8;`],
  ["ternary", (x) => `std::cout << ((${x} == nullptr) ? 5 : 6);`],
];
const cppProg = (body) =>
  `#include <iostream>\n#include <string>\n#include <utility>\nint main() {\n${body}\n return 0;\n}`;
const runCpp = async (body) => {
  const d = getDefinition("cpp");
  return d.simulate(cppProg(body), structuredClone(d.model.defaults));
};

test("batch115-stdnull: cpp 空白種×挿入位置×出現表面の全組み合わせが名指し停止する", async () => {
  let n = 0;
  for (const [wsId, w] of WS) {
    for (const [posId, mk] of POS) {
      const expr = mk(w);
      for (const [surfId, mkBody] of SURF_CPP) {
        const r = await runCpp(mkBody(expr));
        assert.ok(
          isNamedStop(r),
          `${wsId}/${posId}/${surfId} (${JSON.stringify(expr)}) should named-stop, got errs=${JSON.stringify(errs(r))} outs=${JSON.stringify(outs(r))}`,
        );
        assert.deepEqual(outs(r).filter((o) => o !== ""), [], `${wsId}/${posId}/${surfId} produced output`);
        n++;
      }
    }
  }
  assert.equal(n, 13 * 3 * 8);
});

const SURF_C = [
  ["cout-printf", (x) => `int* p = ${x}; printf("%d", p == NULL);`, "1"],
  ["assign", (x) => `int* p = ${x}; printf("%d", p == NULL);`, "1"],
  ["compare", (x) => `int* p = NULL; printf("%d", p == ${x});`, "1"],
  ["condition", (x) => `int* p = ${x}; if (p == NULL) printf("7"); else printf("8");`, "7"],
];
const cProg = (body) =>
  `#include <stdio.h>\n#include <stddef.h>\nint main() {\n${body}\n return 0;\n}`;

test("batch115-stdnull: C モードの std::NULL 受理は従来挙動のまま不変（観察分離事項）", async () => {
  const d = getDefinition("c");
  for (const [wsId, w] of WS) {
    for (const [posId, mk] of POS) {
      const expr = mk(w);
      for (const [surfId, mkBody, expected] of SURF_C) {
        const r = await d.simulate(cProg(mkBody(expr)), structuredClone(d.model.defaults));
        assert.deepEqual(errs(r), [], `C ${wsId}/${posId}/${surfId} changed: ${JSON.stringify(errs(r))}`);
        assert.deepEqual(outs(r), [expected], `C ${wsId}/${posId}/${surfId} output changed`);
      }
    }
  }
});

test("batch115-stdnull: 過剰発火なし・従来挙動の保持", async () => {
  // 無修飾 NULL の従来表示
  let r = await runCpp(`std::cout << NULL;`);
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ["null"]);
  // std::nullptr（空白挿入形を含む）
  r = await runCpp(`int* p = nullptr; std::cout << (p == nullptr);`);
  assert.deepEqual(outs(r), ["1"]);
  r = await runCpp(`int* p = std:: nullptr; std::cout << (p == nullptr);`);
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ["1"]);
  // 文字列リテラル内は発火しない
  r = await runCpp(`std::cout << "std:: NULL";`);
  assert.deepEqual(outs(r), ["std:: NULL"]);
  r = await runCpp(`std::cout << "std::NULL";`);
  assert.deepEqual(outs(r), ["std::NULL"]);
  // コメント内は発火しない
  r = await runCpp(`// std:: NULL\n std::cout << 42;`);
  assert.deepEqual(outs(r), ["42"]);
  r = await runCpp(`/* std::\tNULL */ std::cout << 42;`);
  assert.deepEqual(outs(r), ["42"]);
  // NULLX は std::NULL ではない（名指し停止しない）
  r = await runCpp(`std::cout << std:: NULLX;`);
  assert.ok(!isNamedStop(r), `NULLX must not named-stop: ${JSON.stringify(errs(r))}`);
  // 空白を伴う他の std:: 名は従来どおり動く
  r = await runCpp(`std :: cout << 42;`);
  assert.deepEqual(outs(r), ["42"]);
  r = await runCpp(`std :: string s = "hi"; std::cout << s;`);
  assert.deepEqual(outs(r), ["hi"]);
});
