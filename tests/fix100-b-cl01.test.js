import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

// バッチ100 クラスタB CL-01: VBA Format の小数部側スケーリングカンマ。
// 根拠: Microsoft カスタム数値書式規則（#,##0.0,, は 100,000,000 を 100.0 と表示）。
const d = getDefinition("vba");
const run = async (expr) => {
  const code = `Sub Main()\nDebug.Print ${expr}\nEnd Sub`;
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  assert.ok(!r.error, JSON.stringify(r.error));
  const p = r.paths[0];
  assert.ok(!p.error, JSON.stringify(p.error));
  return p.outputs.map(o => String(o.value ?? o.text ?? o.message));
};

test("fix100-b CL-01: 小数部末尾カンマがスケーリングする", async () => {
  assert.deepEqual(await run('Format(1000000, "#,##0.0,,")'), ["1.0"]);
  assert.deepEqual(await run('Format(100000000, "#,##0.0,,")'), ["100.0"]);
  assert.deepEqual(await run('Format(1000000, "0.0,,")'), ["1.0"]);
  assert.deepEqual(await run('Format(100000, "0.0,")'), ["100.0"]);
  assert.deepEqual(await run('Format(1234.56, "0.00,,")'), ["0.00"]);
});

test("fix100-b CL-01: 従来形は保持（整数部カンマ・桁区切り・通常小数）", async () => {
  assert.deepEqual(await run('Format(1234567, "0,")'), ["1235"]);
  assert.deepEqual(await run('Format(1234567, "#,##0")'), ["1,234,567"]);
  assert.deepEqual(await run('Format(1.5, "0.00")'), ["1.50"]);
  assert.deepEqual(await run('Format(1000000, "#,##0.0")'), ["1,000,000.0"]);
});
