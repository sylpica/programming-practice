import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ104 クラスタA2（MECH-1 refeed交差／MECH-M5 setdefB 担体未接続）。
// 期待値は実 CPython 3.12.3 の世界列挙（x は s={1,2,3} の pop 戻り値で
// {1,2,3}、u は int(input()) で {1,2,3,5,9} の最大 15 世界）に基づく。
// MECH-1: refeed で複写された dict へ供給源の削除記録の世代を引き継ぐ。
// MECH-M5: setdefB 構築担体の世界別 setdefault 適用（吸収は原子キー×
// 既条件付きエントリの形に限定）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const UNK_MARK = "実行時に決まる：";
const SU = "s={1,2,3}\nx=s.pop()\nu=int(input())\n";
const LIT = SU + "d={x: 'a', u: 'b', 5: 'c'}\n";
const REFEED = "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\n";
const SETDEFB = SU + "d={}\nd.setdefault(x, 'a')\nd.setdefault(u, 'b')\nd.setdefault(5, 'c')\n";

const allKeyError = async (code) => {
  const r = await run(code);
  assert.ok(r.paths.length >= 1, code);
  assert.ok(r.paths.every((p) => p.error), code + " paths=" + JSON.stringify(r.paths.map((p) => p.outputs)));
  assert.ok(errKinds(r).every((e) => e.startsWith("KeyError")), code);
};
const undet = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.ok(outTexts(r).length > 0 && outTexts(r).every((t) => t.includes(UNK_MARK)), code + " -> " + JSON.stringify(outTexts(r)));
};
const noDetValue = async (code, bad) => {
  const r = await run(code);
  assert.ok(!outTexts(r).includes(bad), code + " -> " + JSON.stringify(outTexts(r)));
};

/* ---- MECH-1: refeed 交差（削除記録の世代引き継ぎ） ---- */
test("fix104-a2 MECH-1 del+pop 後の refeed 先 getitem は全世界 KeyError（'c' 捏造の是正）", async () => {
  await allKeyError(LIT + "del d[u]\nd.pop(x)\n" + REFEED + "print(d[u])");
  await allKeyError(LIT + "d.pop(u, None)\nd.pop(x)\n" + REFEED + "print(d[u])");
  await allKeyError(LIT + "del d[u]\nd.pop(u, None)\nd.pop(x)\n" + REFEED + "print(d[u])");
});
test("fix104-a2 MECH-1 refeed 後の len は確定誤値を出さず KeyError パスを持つ", async () => {
  // オラクルは全世界 KeyError（del d[u] が pop 済みキーへの再削除になる）。
  // 土台の FAB は確定 '1' の提示だった。是正後は KeyError パスが存在し、
  // 残るパスも未確定止まり（確定誤値を出さない）であることを固定する
  for (const pre of ["del d[x]\nd.pop(u, None)\ndel d[u]\n", "d.pop(x)\nd.pop(u, None)\ndel d[u]\n"]) {
    const code = LIT + pre + REFEED + "print(len(d))";
    const r = await run(code);
    assert.ok(errKinds(r).some((e) => e.startsWith("KeyError")), code);
    assert.ok(outTexts(r).every((t) => t.includes(UNK_MARK)), code + " -> " + JSON.stringify(outTexts(r)));
  }
});
test("fix104-a2 MECH-1 二重 refeed でも削除記録の世代が引き継がれる", async () => {
  await allKeyError(LIT + "del d[u]\nd.pop(x)\n" + REFEED + "e={}\nfor k in d:\n    e[k]=d[k]\nd=e\nprint(d[u])");
});
test("fix104-a2 MECH-1 隣接形の保持: 削除なし refeed の len は未確定のまま", async () => {
  await undet(SU + "d={}\nd.update({x: 'a', u: 'b', 5: 'c'})\n" + REFEED + "print(len(d))");
});
test("fix104-a2 MECH-1 setdefu／updU を挟まない refeed 先で再追加キーの値は捏造しない", async () => {
  await noDetValue(LIT + "d.setdefault(u, 'z')\ndel d[u]\nd.pop(x)\n" + REFEED + "print(d[u])", "'c'");
});

/* ---- MECH-M5: setdefB 構築担体（到達点の固定） ---- */
test("fix104-a2 M5 setdefB 構築は安全側（未確定）の境界を保つ", async () => {
  // 世界別適用＋通常エントリ挿入の拡張は対象7件を解消したが、カタログ
  // 部分集合32,012件で setdefB×2段変更形に clean→欠陥の悪化遷移300件
  // （SPURIOUS-ERR／WORLD-DROP。原子キー衝突世界が getitem 被覆・len・
  // 等値の消費者に見えないため）を出したため撤回した（報告書 §1-2）。
  // 消費側（A1 所有）の被覆・基数・等値の整備が前提であり、本バッチでは
  // 土台の安全側境界（未確定）を保持することを固定する
  await undet(SETDEFB + "del d[x]\nprint(d[x])");
  await undet(SETDEFB + "print(d[5])");
});
