// B95 クラスタB 家族：C（R33-39 memcpy 家族の文字列リテラル受理）
// 実 C（gcc -std=c11 実走）で文字列リテラルが const char* へ減衰し正当な
// ことを確認済み。memcmp／strncmp 等は byteSource 経由で従来から受理して
// おり、同根の不整合は memCopy／memCopyS 家族だけにあった。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const runC = async (body) => {
  const d = await ready("c");
  const code = `#include <string.h>\n#include <stdio.h>\nint main(void){ ${body} }`;
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const expectOut = async (body, expected) => {
  const r = await runC(body);
  assert.equal(errOf(r), null, `${body} => ${JSON.stringify(errOf(r))}`);
  assert.deepEqual(outs(r), expected, body);
};
const expectErr = async (body, part, category) => {
  const r = await runC(body);
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${body}`);
  if (part) assert.ok(String(e.message).includes(part), `${body} => ${e.message}`);
  if (category) assert.equal(e.category, category, `${body} => ${e.category}`);
};

test("B95 R33-39: memcpy／memmove の第2引数の文字列リテラルを受理する", async () => {
  await expectOut('char d[8]; memcpy(d, "hello", 6); printf("%s", d); return 0;', ["hello"]);
  await expectOut('char d[8]; memmove(d, "hello", 6); printf("%s", d); return 0;', ["hello"]);
  await expectOut('char d[8]; char *p = memcpy(d, "hello", 6); printf("%s", p); return 0;', ["hello"]);
  await expectOut('char d[8]; memcpy(d, "hi", 3); printf("%s", d); return 0;', ["hi"]);
});

test("B95 R33-39 同根: memcpy_s／memmove_s のコピー元リテラルも受理する", async () => {
  await expectOut('char d[8]; int e = memcpy_s(d, 8, "hello", 6); printf("%s %d", d, e); return 0;', ["hello 0"]);
  await expectOut('char d[8]; int e = memmove_s(d, 8, "hello", 6); printf("%s %d", d, e); return 0;', ["hello 0"]);
});

test("B95 R33-39 保持: ポインタでない引数・範囲超過・宛先リテラルは従来どおり停止", async () => {
  await expectErr('char d[8]; memcpy(d, 42, 6); printf("%s", d); return 0;', "ポインタが必要です", "CompileError");
  await expectErr('char d[16]; memcpy(d, "hello", 10); printf("%s", d); return 0;', "範囲を超える", "未定義動作");
  await expectErr('char d[8]; memcpy("abc", d, 2); printf("%s", d); return 0;', "文字列リテラルへの書き込み", "未定義動作");
});

test("B95 R33-39 対照: strcpy／strcat／strncpy／memcmp のリテラル受理は不変", async () => {
  await expectOut('char d[8]; strcpy(d, "hello"); printf("%s", d); return 0;', ["hello"]);
  await expectOut('char d[8]; strncpy(d, "hi", 8); printf("%s", d); return 0;', ["hi"]);
  await expectOut('int r = memcmp("abc", "abd", 3); printf("%d", r < 0); return 0;', ["1"]);
});
