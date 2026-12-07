// 修正バッチ48（収束判定ラウンド第5試行の統合）で統合側が追加した
// 回帰テスト。期待値は全て実機・一次情報の実測で固定した。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  return d;
}
const dR = await makeDef("r");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};

// 統合裁定 (D)：AutoHotkey v2 の or-maybe（??）を共有パーサ／評価器へ
// 実装した（SMALL レーンの実装仕様どおり：左辺の名前が未設定なら右辺、
// 設定済みなら "" や 0 でもその値）。
// CONV-R7-SMALL 是正：同じ裁定で実装した ??= は、公式ドキュメントの
// 代入演算子表（:= += -= *= /= //= .= |= &= ^= >>= <<= >>>=）に存在
// しない演算子だった（第6試行で原典再取得により判明）。??= の実装は
// 撤回し、prescan の名指し停止へ戻した。あわせて ?? の左辺は公式
// ドキュメント（"which must be a variable"）と公式ソース
// （script.cpp の ExpressionToPostfix：直前が SYM_VAR／SYM_DYNAMIC
// でなければ構文エラー）どおり変数に限る是正を行った。?? 自体は
// 右結合（同ソースの優先順位表）であり、連鎖の受理は正しい。
import { applyAdvancedEngine as applyAhk } from "../js/types/autohotkey/advanced-engine.js";
const dAhk = getDefinition("autohotkey");
applyAhk(dAhk);
{
  const loaded = await loadAdvanced(dAhk);
  const merged = mergeCatalog(
    { reference: dAhk.reference, templates: dAhk.templates, glossary: dAhk.glossary || [] },
    loaded,
  );
  dAhk.__catalogReference = merged.reference;
}
const runAhk = async (code) =>
  dAhk.simulate(code, structuredClone({ ...dAhk.model.defaults, event: null }));
const ahkVars = async (code) => (await runAhk(code)).paths[0].vars;
const ahkErr = async (code) => {
  const r = await runAhk(code);
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};

test("integration48 AHK ??: 未設定の名前は右辺へ、設定済みはその値を返す", async () => {
  assert.equal((await ahkVars("x := y ?? 42")).x, 42);
  assert.equal((await ahkVars("y := 5\nx := y ?? 42")).x, 5);
  assert.equal((await ahkVars('y := ""\nx := y ?? 42')).x, "");
  assert.equal((await ahkVars("y := 0\nx := y ?? 42")).x, 0);
  assert.equal((await ahkVars("x := (y ?? 42)")).x, 42);
  assert.equal(await ahkErr("x := y ?? z"), "未定義の名前：z");
  // 複合式の左辺は受理しない（公式ドキュメント／公式ソースどおり
  // 左辺は変数でなければならない。従来ピンは未設定名の停止だったが、
  // 是正後は規則そのものを名指す構文エラーで止まる）。
  assert.match(
    await ahkErr("x := y + 1 ?? 42"),
    /^\?\? の左辺は変数でなければなりません/,
  );
});

test("integration48 AHK ??=: 公式の代入演算子表に無いため名指し停止（CONV-R7-SMALL 是正）", async () => {
  // 旧ピンは「未設定なら代入、設定済みなら何もしない」という挙動を
  // 固定していたが、その前提（??= が v2 の正式な代入演算子）が公式
  // ドキュメント原典に反していたため、名指し停止へ是正した。
  assert.match(
    await ahkErr("x ??= 5"),
    /この構文は説明に対応していません：複合代入演算子 \?\?=/,
  );
  assert.match(
    await ahkErr("x := 1\nx ??= 5"),
    /この構文は説明に対応していません：複合代入演算子 \?\?=/,
  );
  assert.match(
    await ahkErr("y := (x ??= 5)"),
    /この構文は説明に対応していません：複合代入演算子 \?\?=/,
  );
});

// 統合裁定 (E)：R の末尾・先頭ドット名（na.、x.、.x、a..b）を共有
// 字句基盤の R 方言規則で受理する（実 R 4.3.3 の名前規則どおり。
// 数値リテラル 1.／.5 の境界は不変）。
const outOfR = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
test("integration48 R dot-names: 末尾・先頭ドット名を実 R どおり受理する", async () => {
  assert.deepEqual(outOfR(await runR("print(mean(c(1, 2, NA), na. = TRUE))")), ["1.5"]);
  assert.deepEqual(outOfR(await runR("x. <- 5; print(x.)")), ["5"]);
  assert.deepEqual(outOfR(await runR(".x <- 2; print(.x)")), ["2"]);
  assert.deepEqual(outOfR(await runR("a..b <- 7; print(a..b)")), ["7"]);
  assert.deepEqual(outOfR(await runR("my.var <- 3; print(my.var)")), ["3"]);
  assert.deepEqual(outOfR(await runR("print(1. + 1)")), ["c(2)"]);
  assert.deepEqual(outOfR(await runR("print(.5 + .5)")), ["c(1)"]);
  assert.equal(errOf(await runR("print(x.5)")), "未定義の名前：x.5");
});

// 統合裁定 (c)：XSEM×R-JS 併合後の実 R 4.3.3 再実測で発見した文言差。
// 文字列への単項 - / + は実 R では "invalid argument to unary operator"
// （従来のアプリ文言 "non-numeric argument to unary operator" は
// 二項演算文言の流用で誤り）。! は "invalid argument type" で一致。
test("integration48 R unary: 文字列への単項演算子の文言は実 R どおり", async () => {
  assert.equal(errOf(await runR('print(-"a")')), "invalid argument to unary operator");
  assert.equal(errOf(await runR('print(+"a")')), "invalid argument to unary operator");
  assert.equal(errOf(await runR('print(-"1")')), "invalid argument to unary operator");
  assert.equal(errOf(await runR('print(!"a")')), "invalid argument type");
  assert.equal(errOf(await runR('print(-c("a", "b"))')), "invalid argument to unary operator");
});
