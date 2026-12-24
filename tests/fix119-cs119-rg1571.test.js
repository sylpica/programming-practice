// 修正バッチ119・レーン cs119（RG-1571）回帰テスト
// C# 定数メンバー（型名.MaxValue／MinValue）を含む定数式の算術
// オーバーフロー。期待値はすべて実 Roslyn（csc 8.0.428、
// ~/dotnet）で 2026-12-12 に直接実測した値・診断に基づく
// （証跡：work/fix119/cs119-work/csc-results*.txt、
//  アプリ側照合：app-results*-after.txt）。
// 実 csc の結論区分：
//   CS0220＝コンパイル時オーバーフロー（アプリは CompileError
//   「整数のオーバーフロー」で停止させるのがリテラル形との整合）
//   CS0221＝定数キャスト範囲外（アプリは CS0221 明記の CompileError）
//   CS0031＝定数変換範囲外（アプリの変換経路は OverflowException
//   カテゴリで停止するのが既存のリテラル形 T04 と同一の帰属）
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
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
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

async function run(id, code) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  return d.simulate(code, model);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));

const ok = async (code, expected) => {
  const r = await run("csharp", "using System;\n" + code + "\n");
  assert.equal(errOf(r), null, `${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, code);
};
// CS0220 相当：CompileError「整数のオーバーフロー」で停止すること
const ngOverflow = async (code) => {
  const r = await run("csharp", "using System;\n" + code + "\n");
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  assert.equal(e.category, "CompileError", `${code} => ${e.category}:${e.message}`);
  assert.ok((e.message || "").includes("整数のオーバーフロー"), `${code} => ${e.message}`);
};
// 停止することだけを固定する形（カテゴリは変換経路の既存帰属に従う）
const ngStop = async (code, msgPart) => {
  const r = await run("csharp", "using System;\n" + code + "\n");
  const e = errOf(r);
  assert.ok(e, `受理されてしまった: ${code}`);
  if (msgPart) assert.ok((e.message || "").includes(msgPart), `${code} => ${e.message}`);
};

/* ---- 是正形：確定6形（第42試行報告書 §2 #5） ---- */
test("RG-1571: 確定6形は全て CS0220 相当で停止する", async () => {
  await ngOverflow("Console.WriteLine(uint.MaxValue + 1u == 0u);");
  await ngOverflow("Console.WriteLine(uint.MaxValue + 1u);");
  await ngOverflow("Console.WriteLine(uint.MaxValue * 2u);");
  await ngOverflow("Console.WriteLine(int.MaxValue + 1 == int.MinValue);");
  await ngOverflow("Console.WriteLine(int.MaxValue * 2);");
  await ngOverflow("Console.WriteLine(int.MinValue - 1);");
});

/* ---- 是正形：隣接面（二項・入れ子・別位置） ---- */
test("RG-1571: 二項・入れ子・宣言・比較・三項の内部でも停止する", async () => {
  await ngOverflow("Console.WriteLine(int.MaxValue + 1);");
  await ngOverflow("Console.WriteLine(uint.MaxValue + 1);"); // int リテラル側（uint 定数演算）
  await ngOverflow("Console.WriteLine(uint.MaxValue + uint.MaxValue);");
  await ngOverflow("Console.WriteLine(1 + uint.MaxValue);");
  await ngOverflow("Console.WriteLine(1u + uint.MaxValue);");
  await ngOverflow("Console.WriteLine(int.MinValue * -1);");
  await ngOverflow("Console.WriteLine(int.MinValue * 2);");
  await ngOverflow("Console.WriteLine(uint.MaxValue * uint.MaxValue);");
  await ngOverflow("Console.WriteLine(int.MaxValue - int.MinValue);");
  await ngOverflow("Console.WriteLine(ushort.MaxValue * ushort.MaxValue);"); // int 昇格後の桁あふれ
  await ngOverflow("Console.WriteLine(uint.MinValue - 1u);");
  await ngOverflow("Console.WriteLine(int.MaxValue - -1);");
  await ngOverflow("Console.WriteLine(int.MinValue + -1);");
  await ngOverflow("Console.WriteLine((int.MaxValue + 1) + 1);");
  await ngOverflow("Console.WriteLine(int.MaxValue + 1 + 1);");
  await ngOverflow("Console.WriteLine(2 * int.MaxValue);");
  await ngOverflow("Console.WriteLine(2 * (int.MaxValue + 1));");
  await ngOverflow("Console.WriteLine(int.MaxValue * 2 + 1);");
  await ngOverflow("Console.WriteLine(int.MaxValue + char.MaxValue);"); // char 定数はコード値で畳まれる
  await ngOverflow("int x = int.MaxValue + 1; Console.WriteLine(x);");
  await ngOverflow("long x = int.MaxValue + 1; Console.WriteLine(x);"); // 変換前の int 演算で畳まれる
  await ngOverflow("uint u = int.MaxValue + 1; Console.WriteLine(u);");
  await ngOverflow("Console.WriteLine((long)(int.MaxValue + 1));");
  await ngOverflow("Console.WriteLine(int.MaxValue + 1 > 0);");
  await ngOverflow("Console.WriteLine(true ? int.MaxValue + 1 : 0);");
  // CLR エイリアス名形
  await ngOverflow("Console.WriteLine(Int32.MaxValue + 1);");
  await ngOverflow("Console.WriteLine(UInt32.MaxValue + 1u);");
});

/* ---- 是正形：単項マイナスと checked 文脈（ピン付け替え分を含む） ---- */
test("RG-1571: -int.MinValue と checked 文脈の定数形は CS0220 相当", async () => {
  await ngOverflow("Console.WriteLine(-int.MinValue);");
  await ngOverflow("Console.WriteLine(checked(-int.MinValue));");
  await ngOverflow("checked { Console.WriteLine(-int.MinValue); }");
  await ngOverflow("Console.WriteLine(checked(uint.MaxValue + 1u));");
  await ngOverflow("checked { Console.WriteLine(int.MaxValue + 1); }");
  await ngOverflow("Console.WriteLine(checked(int.MaxValue + 1));");
});

/* ---- 是正形：定数 0 除算の帰属と MinValue / -1 ---- */
test("RG-1571: 定数 0 除算は CompileError、定数 MinValue % -1 は 0", async () => {
  // 実 csc は CS0020。リテラル形（2147483647 / 0）と同じ CompileError 帰属。
  const r1 = await run("csharp", "using System;\nConsole.WriteLine(uint.MaxValue / 0u);\n");
  assert.equal(errOf(r1)?.category, "CompileError");
  assert.ok(errOf(r1).message.includes("整数の0除算です"));
  const r2 = await run("csharp", "using System;\nConsole.WriteLine(int.MaxValue / 0);\n");
  assert.equal(errOf(r2)?.category, "CompileError");
  // 実 csc：定数形の剰余はオーバーフローしない（全文化脈で 0）、
  // unchecked の定数除算は最小値自身に折り返る。
  await ok("Console.WriteLine(int.MinValue % -1);", ["0"]);
  await ok("Console.WriteLine(unchecked(int.MinValue / -1));", ["-2147483648"]);
  // 定数形の除算は従来どおり停止（カテゴリはリテラル形と同一の帰属）
  await ngStop("Console.WriteLine(int.MinValue / -1);", "整数除算のオーバーフロー");
});

/* ---- 是正形：定数キャスト（CS0221）と定数変換（CS0031 相当） ---- */
test("RG-1571: メンバー定数の定数キャスト・定数変換も範囲検査される", async () => {
  const ngCast = async (code) => {
    const r = await run("csharp", "using System;\n" + code + "\n");
    const e = errOf(r);
    assert.ok(e, `受理されてしまった: ${code}`);
    assert.equal(e.category, "CompileError", `${code} => ${e.category}:${e.message}`);
    assert.ok((e.message || "").includes("CS0221"), `${code} => ${e.message}`);
  };
  await ngCast("Console.WriteLine((byte)int.MaxValue);");
  await ngCast("Console.WriteLine((byte)(uint.MaxValue));");
  await ngCast("Console.WriteLine(checked((byte)int.MaxValue));");
  await ngCast("byte b = (byte)(byte.MaxValue + 1); Console.WriteLine(b);");
  await ngCast("Console.WriteLine((char)(int.MaxValue));");
  // 明示 unchecked の定数キャストは実 csc どおり折り返す
  await ok("Console.WriteLine(unchecked((byte)int.MaxValue));", ["255"]);
  // 実 csc は CS0031。アプリは変換経路の既存帰属（リテラル形と同一）で停止する
  await ngStop("byte b = int.MaxValue; Console.WriteLine(b);", "変換が範囲外です");
  await ngStop("byte b = byte.MaxValue + 1; Console.WriteLine(b);", "変換が範囲外です");
});

/* ---- 保持形：境界ちょうど・昇格・変数形・unchecked は従来どおり ---- */
test("RG-1571: 境界ちょうどと範囲内の定数式は従来どおり受理される", async () => {
  await ok("Console.WriteLine(int.MaxValue);", ["2147483647"]);
  await ok("Console.WriteLine(int.MinValue);", ["-2147483648"]);
  await ok("Console.WriteLine(uint.MaxValue);", ["4294967295"]);
  await ok("Console.WriteLine(int.MaxValue + 0);", ["2147483647"]);
  await ok("Console.WriteLine(int.MinValue - 0);", ["-2147483648"]);
  await ok("Console.WriteLine(int.MaxValue * 1);", ["2147483647"]);
  await ok("Console.WriteLine(-int.MaxValue);", ["-2147483647"]);
  await ok("Console.WriteLine(-int.MaxValue - 1);", ["-2147483648"]);
  await ok("Console.WriteLine(int.MinValue + int.MaxValue);", ["-1"]);
  await ok("Console.WriteLine(uint.MinValue + uint.MaxValue);", ["4294967295"]);
  await ok("Console.WriteLine(uint.MaxValue - 4294967295u);", ["0"]);
  await ok("Console.WriteLine(int.MaxValue % 2);", ["1"]);
  await ok("Console.WriteLine(uint.MaxValue % 2u);", ["1"]);
  await ok("Console.WriteLine(int.MinValue / 1);", ["-2147483648"]);
  await ok("Console.WriteLine(~int.MinValue);", ["2147483647"]);
  await ok("Console.WriteLine(~uint.MaxValue);", ["0"]);
  // long への昇格で範囲内に収まる形
  await ok("Console.WriteLine(int.MaxValue + 1L);", ["2147483648"]);
  await ok("Console.WriteLine(uint.MaxValue - -1u);", ["4294967296"]);
  await ok("Console.WriteLine(-uint.MaxValue);", ["-4294967295"]);
});

test("RG-1571: 小さい型は int 昇格の範囲内で従来どおり受理される", async () => {
  await ok("Console.WriteLine(byte.MaxValue + 1 == 256);", ["True"]);
  await ok("Console.WriteLine(short.MaxValue + 1);", ["32768"]);
  await ok("Console.WriteLine(short.MaxValue + short.MaxValue);", ["65534"]);
  await ok("Console.WriteLine(ushort.MaxValue + 1);", ["65536"]);
  await ok("Console.WriteLine(sbyte.MaxValue + 1);", ["128"]);
  await ok("Console.WriteLine(sbyte.MinValue - 1);", ["-129"]);
  await ok("Console.WriteLine(byte.MaxValue * 2);", ["510"]);
  await ok("Console.WriteLine(short.MaxValue * short.MaxValue);", ["1073676289"]);
  await ok("Console.WriteLine(byte.MaxValue * byte.MaxValue);", ["65025"]);
  await ok("Console.WriteLine(sbyte.MinValue * -1);", ["128"]);
  await ok("Console.WriteLine(char.MaxValue + 1);", ["65536"]);
  await ok("Console.WriteLine(char.MaxValue + char.MaxValue);", ["131070"]);
  await ok("Console.WriteLine(-sbyte.MinValue);", ["128"]);
  await ok("Console.WriteLine(-short.MinValue);", ["32768"]);
  await ok("Console.WriteLine(Int16.MaxValue + 1);", ["32768"]);
  await ok("Console.WriteLine(Byte.MaxValue + 1);", ["256"]);
  // シフトは実 csc でも折り返し（CS0220 にならない）
  await ok("Console.WriteLine(int.MaxValue << 1);", ["-2"]);
  await ok("Console.WriteLine(int.MinValue << 1);", ["0"]);
  await ok("Console.WriteLine(int.MaxValue >> 1);", ["1073741823"]);
});

test("RG-1571: 変数形・実行時形・unchecked 形は従来どおり", async () => {
  await ok("uint u = uint.MaxValue; Console.WriteLine(u + 1u == 0u);", ["True"]);
  await ok("uint u = uint.MaxValue; Console.WriteLine(u + 1u);", ["0"]);
  await ok("int i = int.MaxValue; Console.WriteLine(i + 1);", ["-2147483648"]);
  await ok("int i = int.MinValue; Console.WriteLine(-i);", ["-2147483648"]);
  await ok("int x = 5; Console.WriteLine(x + int.MaxValue);", ["-2147483644"]);
  await ok("Console.WriteLine(unchecked(uint.MaxValue + 1u));", ["0"]);
  await ok("Console.WriteLine(unchecked(int.MaxValue + 1));", ["-2147483648"]);
  await ok("unchecked { Console.WriteLine(int.MaxValue + 1); }", ["-2147483648"]);
  await ok("Console.WriteLine(unchecked(-int.MinValue));", ["-2147483648"]);
  await ok("Console.WriteLine(unchecked(int.MinValue - 1));", ["2147483647"]);
  await ok("Console.WriteLine(unchecked(uint.MinValue - 1u));", ["4294967295"]);
  // checked の変数形は実行時 OverflowException（従来どおり）
  const r = await run("csharp", "using System;\nint i = int.MinValue; checked { Console.WriteLine(-i); }\n");
  assert.ok(errOf(r), "変数形 checked 単項否定が受理された");
  assert.equal(errOf(r).category, "OverflowException");
  // リテラル定数形は従来どおり CompileError（回帰確認）
  await ngOverflow("Console.WriteLine(4294967295u + 1u);");
  await ngOverflow("Console.WriteLine(2147483647 + 1);");
});
