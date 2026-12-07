import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { definition as ps } from "../js/types/powershell/index.js";
import { definition as cmd } from "../js/types/cmd/index.js";

// 収束判定ラウンド1 統合（修正バッチ36／MUSE-CONV-R1-INTEGRATION）
// REC-1: reference-r6.json の陳腐化セル2件（cmd／変数展開 description、
// powershell／論理演算子 caution）をアプリ側へ同期した是正の回帰固定。
// 従来の r6 同期テストはスポット照合のみで全行同期を強制するものが無く、
// 修正バッチ17でアプリ側が拡張された際に個票が取り残された（REC-1 の来歴）。
// 本テストは r6 の全行×テキストセル（description／example／returns／caution／
// source）が定義と完全一致すること、および双方向に欠落行が無いことを固定する。

const r6 = JSON.parse(
  fs.readFileSync(
    new URL("../docs/audit/reference-r6.json", import.meta.url),
    "utf8",
  ),
);
const defs = { cmd, powershell: ps };
const FIELDS = ["description", "example", "returns", "caution", "source"];

test("conv-r1-integration REC-1: every reference-r6 row is in full sync with the definitions", () => {
  assert.equal(r6.length, 80); // cmd 28 + powershell 52
  for (const row of r6) {
    const item = defs[row.kind].reference.find((r) => r.name === row.name);
    assert.ok(item, `r6 ${row.kind}/${row.name} に対応する定義項目が無い`);
    for (const f of FIELDS)
      assert.equal(row[f], item[f], `r6 ${row.kind}/${row.name}.${f}`);
  }
  for (const [kind, def] of Object.entries(defs))
    for (const item of def.reference)
      assert.ok(
        r6.find((e) => e.kind === kind && e.name === item.name),
        `定義 ${kind}/${item.name} の r6 行が無い`,
      );
});

test("conv-r1-integration REC-1: the two previously stale cells carry the batch-17 wording", () => {
  const cmdRow = r6.find((e) => e.kind === "cmd" && e.name === "変数展開");
  assert.ok(cmdRow.description.includes("部分文字列（%NAME:~0,3%の形"));
  assert.ok(cmdRow.description.includes("置換（%NAME:検索=置換%の形"));
  const psRow = r6.find(
    (e) => e.kind === "powershell" && e.name === "論理演算子",
  );
  assert.ok(
    psRow.caution.includes(
      "モデルでは -and が -or／-xor より強く結合します（実 PowerShell では -and／-or／-xor は同格で左結合です）",
    ),
  );
});
