// 修正バッチ105 クラスタB：C／C++ 家族。
// CSC-05（大域変数と同名ローカルの遮蔽の虚偽拒否）と
// D-ASEM3-R34-02（fgets 失敗時のバッファ空化）。
// オラクル：gcc／g++ 13.3.0 実走（CSC-05 は双方 1 を出力）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine } from "../js/types/c/advanced-engine.js";
applyAdvancedEngine(getDefinition("c"));

async function run(id, code) {
  const d = getDefinition(id);
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths?.[0];
  return {
    error: r.error?.message ?? p?.error?.message ?? null,
    category: r.error?.category ?? p?.error?.category ?? null,
    outputs: (p?.outputs ?? []).map((o) => o.text),
  };
}

test("CSC-05: 大域変数と同名のローカルが遮蔽として受理される（C／C++、gcc／g++ 実走は 1）", async () => {
  let r = await run("c", "#include <stdio.h>\nint g = 7;\nint main(){ int g = 1; printf(\"%d\", g); return 0; }");
  assert.deepEqual(r.outputs, ["1"]);
  r = await run("cpp", "#include <cstdio>\nint g = 7;\nint main(){ int g = 1; printf(\"%d\", g); return 0; }");
  assert.deepEqual(r.outputs, ["1"]);
  // ローカルへの代入もローカル側に効く。
  r = await run("c", "#include <stdio.h>\nint g = 7;\nint main(){ int g = 1; g = 5; printf(\"%d\", g); return 0; }");
  assert.deepEqual(r.outputs, ["5"]);
});

test("CSC-05: 真の重複（同一スコープ・大域同士）は従来どおり拒否される", async () => {
  let r = await run("c", "#include <stdio.h>\nint main(){ int g = 1; int g = 2; printf(\"%d\", g); return 0; }");
  assert.match(r.error ?? "", /同じスコープで名前が重複しています/);
  r = await run("c", "#include <stdio.h>\nint g = 7;\nint g = 8;\nint main(){ return 0; }");
  assert.match(r.error ?? "", /同じスコープで名前が重複しています/);
  r = await run("cpp", "#include <cstdio>\nint g = 7;\nint g = 8;\nint main(){ return 0; }");
  assert.match(r.error ?? "", /同じスコープで名前が重複しています/);
});

test("CSC-05: 入れ子ブロックの遮蔽は従来どおり（C）", async () => {
  const r = await run("c", "#include <stdio.h>\nint main(){ int g = 1; { int g = 2; printf(\"%d\", g); } printf(\"%d\", g); return 0; }");
  assert.deepEqual(r.outputs, ["2", "1"]);
});

test("D-ASEM3-R34-02: fgets 失敗（EOF）時はバッファを変更しない", async () => {
  // 未初期化バッファの読み取りは scanf 形と同じく未定義動作で停止する
  // （従来はバッファ先頭が 0 で潰され "[]" と表示されていた）。
  let r = await run("c", "#include <stdio.h>\nint main(){ char buf[16]; fgets(buf, 16, stdin); printf(\"[%s]\", buf); return 0; }");
  assert.equal(r.category, "未定義動作");
  assert.match(r.error ?? "", /未初期化の文字です/);
  // 初期化済みバッファは失敗後も内容が残る（実 C どおり）。
  r = await run("c", "#include <stdio.h>\n#include <string.h>\nint main(){ char buf[16]; strcpy(buf, \"abc\"); fgets(buf, 16, stdin); printf(\"[%s]\", buf); return 0; }");
  assert.deepEqual(r.outputs, ["[abc]"]);
  // 戻り値の NULL チェック形は従来どおり NULL が返る。
  r = await run("c", "#include <stdio.h>\nint main(){ char buf[16]; char *p = fgets(buf, 16, stdin); printf(\"%d\", p == NULL); return 0; }");
  assert.deepEqual(r.outputs, ["1"]);
});
