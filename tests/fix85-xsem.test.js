// B85 クラスタB（XSEM）
// F10-XSEM-01 の統括再裁定（2026-11-30、ゲート回帰是正）の固定確認。
// 当初 CP0 §1 裁定で「式形の符号なし狭型への代入は CS0266」と是正
// したが、両TZゲートでバッチ2確定のピンテスト（muse-fix-batch2-
// cfamily の D3-followup）が fail し、統括が裁定を訂正した：
//   符号なし狭型（byte／ushort／uint／ulong）へのローカル変数代入は、
//   平文変数形でも式形（-x、u - 1、iv + 0 等）でも、変数を含む式は
//   定数ではないため静的検査の対象外とし、unchecked の折り返しで
//   受理する――これがバッチ2確定の開示済みモデル（台帳 RG-506
//   「符号なし型はバッチ2確定の開示済みモデル規則を維持」）。
//   符号つき／符号なしの非対称自体がモデルである。
// 区別の明記：実 Roslyn csc 8.0.428 は下記のローカル変数形（平文・
// 式形とも）と配列要素形の全てに CS0266 を出す（2026-11-30 実測）。
// アプリがローカル変数形を受理するのは実 csc との意図的な乖離で
// あり、開示済みモデルとして受理する。ただし次の2つはモデルでも
// CS0266 のまま維持する：
//   - 配列要素形 a[0] = x（バッチ79是正の維持）
//   - 符号つき狭型への式形（従来どおり）
// なお `u = u - 1`（uint 同士の演算）は実 csc も受理し 4294967295
// へ折り返すため、この形は実 csc とも一致する。
// 期待値は土台 7b081c0 挙動の実測（2026-11-30）＋実 csc 対照で確定。
//
// 【修正バッチ127（RG-1591・統括裁定）で前提を付け替え】上記のバッチ2
// モデル（RG-506）は RG-1591 の登録と第46試行の確定を受けて廃止した。
// 実 Roslyn csc 8.0.428 の新規実測（バッチ127 famA127 レーン、PIN1〜
// PIN11）で、平文変数形・式形の全形が CS0266 であることを再確認した
// ため、以下の2テストは折り返し受理から CS0266 拒否へ反転した。
// `u = u - 1`（uint 演算として実 csc も受理）と配列要素形・符号つき
// 形のピンは不変。符号なし項目の caution も追随是正済み。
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
const errOf = (r) => r.error?.message ?? r.paths?.find((p) => p.error)?.error?.message ?? null;
const runWith = async (code) => {
  const d = await ready("csharp");
  return d.simulate(code, structuredClone(d.model.defaults), { operations: 100000000, milliseconds: 120000 });
};
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (code, expected) => {
  const r = await runWith(code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outputs(r), expected, code);
};
const expectErr = async (code, codeName) => {
  const r = await runWith(code);
  assert.ok(errOf(r), `受理されてしまった: ${code}`);
  assert.ok((errOf(r) || "").includes(codeName), `${code} => ${errOf(r)}`);
};

test("B85 XSEM-01: 符号なし狭型への平文変数形は CS0266（バッチ127でモデル廃止）", async () => {
  await expectErr("int iv = 300; byte b = iv; Console.WriteLine(b);", "CS0266");
  await expectErr("long lv = 300L; byte b = lv; Console.WriteLine(b);", "CS0266");
  await expectErr("int iv = 70000; ushort u = iv; Console.WriteLine(u);", "CS0266");
});

test("B85 XSEM-01: 符号なし狭型への式形も CS0266（バッチ127でモデル廃止）。u = u - 1 は実 csc 一致で不変", async () => {
  // D3-followup ピンそのもの（バッチ127で付け替え）
  await expectErr("int x = 5; uint u = -x; Console.WriteLine(u);", "CS0266");
  await expectOut("uint u = 0; u = u - 1; Console.WriteLine(u);", ["4294967295"]);
  // その他の式形（バッチ127で実 csc 再実測のうえ反転）
  await expectErr("int iv = 300; byte b = iv + 0; Console.WriteLine(b);", "CS0266");
  await expectErr("int iv = 300; byte b = -iv; Console.WriteLine(b);", "CS0266");
  await expectErr("int iv = 7; uint x = iv + 0; Console.WriteLine(x);", "CS0266");
  await expectErr("long lv = 300L; ulong x = lv + 0; Console.WriteLine(x);", "CS0266");
  await expectErr("int iv = 70000; ushort u = iv * 1; Console.WriteLine(u);", "CS0266");
});

test("B85 XSEM-01 再裁定: 配列要素形は CS0266 のまま（バッチ79是正の維持）", async () => {
  await expectErr("byte[] a = new byte[1]; int x = 300; a[0] = x; Console.WriteLine(a[0]);", "CS0266");
  await expectErr("byte[] a = new byte[1]; int x = 300; a[0] = x + 0; Console.WriteLine(a[0]);", "CS0266");
});

test("B85 XSEM-01 再裁定: 符号つき狭型への式形は CS0266、拡大形は不変", async () => {
  await expectErr("int iv = 300; short s = iv + 0; Console.WriteLine(s);", "CS0266");
  await expectOut("int iv = 7; long l = iv + 0; Console.WriteLine(l);", ["7"]);
});
