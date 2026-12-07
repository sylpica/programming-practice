// 修正バッチ79・XFUNC-FX レーン（fix79-fx-parser）回帰テスト
// 対象（集中ラウンド F4、証跡 work/focus-f4-evidence/xfunc-fx-report.md
// §2-1 が正本）:
// - FX-01（P3）: R 添字スロット読み（script.js の readSlot）の名前付き
//   先読みが `ts[i+1].v === "="` の生値照合のみで "=" 側トークンの種別
//   （k）を検査しておらず、内容が "=" の文字列／文字リテラルが名前
//   区切りとして消費され、x[a "=" 2] 等が本物の名前付き形と同値で
//   無言受理されていた。呼出引数側（XF3-04、バッチ78）には
//   `k !== "string"` ガードが入っており、同型・同根の非対称だった。
// 是正: readSlot の先読みにも呼出引数側と同等の種別ガード
//   （this.ts[this.i + 1]?.k !== "string"）を入れた。本物の "=" トークン
//   は k が "string" ではないため、本物の名前付き添字の受理形は不変。
// オラクル: 実 R 4.3.3（本バッチで直接実行して実測）— 対象形は全て
//   構文エラー "unexpected string constant"、本物の x[a = 2] は y=20。
// 除外形（F4 §2-1 で欠陥範囲から除外）: 書き込み側・[[ 第1スロット・
//   data.frame スロットの文字列形は、是正前後とも停止する（無言受理に
//   はならない）ことと、本物形の挙動が従来どおりであることを固定する。
//   なお文字列形の停止文言は、共通パーサ経路（readSlot）へのガード追加
//   の波及で「] が必要です」等に変わる（停止方向は不変。詳細はレーン
//   報告 XFUNC-FX.md に実測つきで記録）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { parseExpression } from "../js/core/script.js";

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
    const em = loaded?.engineModule;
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
const runWith = async (id, code, model) => {
  const d = await ready(id);
  return d.simulate(code, model || structuredClone(d.model.defaults), {
    operations: 100000000,
    milliseconds: 120000,
  });
};
const varsOf = (r) => (r.paths || []).map((p) => p.vars);

/* ================= FX-01 対象形: 全形状が停止する ================= */

test("FX-01 R: 基本形 x[a \"=\" 2] は停止し値を返さない", async () => {
  const r = await runWith("r", 'x <- c(10,20,30)\ny <- x[a "=" 2]');
  assert.ok(errOf(r));
  assert.deepEqual(varsOf(r), []);
});

test("FX-01 R: 名前付きベクトル v[a \"=\" 1] は停止する", async () => {
  const r = await runWith("r", 'v <- c(a=10,b=20)\ny <- v[a "=" 1]');
  assert.ok(errOf(r));
  assert.deepEqual(varsOf(r), []);
});

test("FX-01 R: 行列の第2スロット m[1, b \"=\" 2]／空スロット後 m[, b \"=\" 2] は停止する", async () => {
  for (const code of [
    'm <- matrix(1:4,nrow=2)\ny <- m[1, b "=" 2]',
    'm <- matrix(1:4,nrow=2)\ny <- m[, b "=" 2]',
  ]) {
    const r = await runWith("r", code);
    assert.ok(errOf(r), code);
    assert.deepEqual(varsOf(r), [], code);
  }
});

test("FX-01 R: x[1, drop \"=\" FALSE] は停止する", async () => {
  const r = await runWith("r", 'x <- c(10,20)\ny <- x[1, drop "=" FALSE]');
  assert.ok(errOf(r));
  assert.deepEqual(varsOf(r), []);
});

test("FX-01 R: [[ の第2スロット v[[\"a\", exact \"=\" FALSE]] は停止する", async () => {
  const r = await runWith("r", 'v <- c(a=10,b=20)\ny <- v[["a", exact "=" FALSE]]');
  assert.ok(errOf(r));
  assert.deepEqual(varsOf(r), []);
});

test("FX-01 R: 呼出引数内 sum(x[a \"=\" 2])／複合形 c(x[a \"=\" 1], x[b \"=\" 3]) は停止する", async () => {
  for (const code of [
    'x <- c(10,20,30)\ny <- sum(x[a "=" 2])',
    'x <- c(10,20,30)\ny <- c(x[a "=" 1], x[b "=" 3])',
  ]) {
    const r = await runWith("r", code);
    assert.ok(errOf(r), code);
    assert.deepEqual(varsOf(r), [], code);
  }
});

test("FX-01 R: リスト表面 l[a \"=\" 2] は停止する", async () => {
  const r = await runWith("r", 'l <- list(a=1,b=2)\ny <- l[a "=" 2]');
  assert.ok(errOf(r));
  assert.deepEqual(varsOf(r), []);
});

test("FX-01 R: 文字リテラル形 x[a '=' 2] は停止する", async () => {
  const r = await runWith("r", "x <- c(10,20,30)\ny <- x[a '=' 2]");
  assert.ok(errOf(r));
  assert.deepEqual(varsOf(r), []);
});

test("FX-01 parseExpression: x[a \"=\" 2] は受理されず indexNames を捏造しない", () => {
  assert.throws(() => parseExpression('x[a "=" 2]', "r"));
  const genuine = parseExpression("x[a = 2]", "r");
  assert.deepEqual(genuine.indexNames, ["a"]);
  const plain = parseExpression("x[2]", "r");
  assert.equal(plain.indexNames, undefined);
});

/* ================= FX-01 対照: 本物の名前付き形は不変 ================= */

test("FX-01 対照: 本物の名前付き添字は全形状で不変（是正前と同値）", async () => {
  const base = await runWith("r", "x <- c(10,20,30)\ny <- x[a = 2]");
  assert.equal(errOf(base), null);
  assert.deepEqual(varsOf(base)[0].y, [20]);
  const named = await runWith("r", "v <- c(a=10,b=20)\ny <- v[a = 1]");
  assert.equal(errOf(named), null);
  // 名前付きベクトルの部分集合は名前を保持する（配列＋ names プロパティ）
  assert.equal(varsOf(named)[0].y[0], 10);
  assert.deepEqual(varsOf(named)[0].y.names, ["a"]);
  const m2 = await runWith("r", "m <- matrix(1:4,nrow=2)\ny <- m[1, b = 2]");
  assert.equal(errOf(m2), null);
  assert.equal(varsOf(m2)[0].y, 3);
  const mEmpty = await runWith("r", "m <- matrix(1:4,nrow=2)\ny <- m[, b = 2]");
  assert.equal(errOf(mEmpty), null);
  assert.deepEqual(varsOf(mEmpty)[0].y, [3, 4]);
  const drop = await runWith("r", "x <- c(10,20)\ny <- x[1, drop = FALSE]");
  assert.equal(errOf(drop), null);
  assert.deepEqual(varsOf(drop)[0].y, [10]);
  const exact = await runWith("r", 'v <- c(a=10,b=20)\ny <- v[["a", exact = FALSE]]');
  assert.equal(errOf(exact), null);
  assert.equal(varsOf(exact)[0].y, 10);
  const lst = await runWith("r", "l <- list(a=1,b=2)\ny <- l[a = 2]");
  assert.equal(errOf(lst), null);
  assert.deepEqual(varsOf(lst)[0].y, { kind: "r-list", items: [2], names: ["b"] });
  const plain = await runWith("r", "x <- c(10,20,30)\ny <- x[2]");
  assert.equal(errOf(plain), null);
  assert.deepEqual(varsOf(plain)[0].y, [20]);
});

/* ================= 除外形の不変（F4 §2-1） ================= */

test("除外形: 書き込み側は文字列形・本物形とも停止する（本物形は従来文言）", async () => {
  const str = await runWith("r", 'x <- c(10,20,30)\nx[a "=" 2] <- 99');
  assert.ok(errOf(str));
  assert.deepEqual(varsOf(str), []);
  const genuine = await runWith("r", "x <- c(10,20,30)\nx[a = 2] <- 99");
  assert.equal(errOf(genuine), "この添字代入は未対応です");
  // 実行時停止のため先行文のパスは残るが、99 は書き込まれていない
  assert.ok(varsOf(genuine).every((v) => v.x === undefined || (v.x.length === 3 && v.x[1] === 20)));
});

test("除外形: [[ 第1スロットは文字列形・本物形とも停止する（本物形は従来文言）", async () => {
  const str = await runWith("r", 'v <- c(a=10,b=20)\ny <- v[[a "=" 1]]');
  assert.ok(errOf(str));
  assert.deepEqual(varsOf(str), []);
  const genuine = await runWith("r", "v <- c(a=10,b=20)\ny <- v[[a = 1]]");
  assert.equal(errOf(genuine), "incorrect number of subscripts");
  assert.ok(varsOf(genuine).every((v) => v.y === undefined));
});

test("除外形: data.frame スロットは文字列形・本物形とも停止する（本物形は従来文言）", async () => {
  const str = await runWith("r", 'd <- data.frame(a=1:2,b=3:4)\ny <- d[1, b "=" 2]');
  assert.ok(errOf(str));
  assert.deepEqual(varsOf(str), []);
  const genuine = await runWith("r", "d <- data.frame(a=1:2,b=3:4)\ny <- d[1, b = 2]");
  assert.equal(errOf(genuine), "unused argument (b = 2)");
  assert.ok(varsOf(genuine).every((v) => v.y === undefined));
});

/* ================= RG-1151（XF3-04）の非回帰 ================= */

test("非回帰: 呼出引数側 c(a \"=\" 1) は引き続き停止し、本物形 c(a = 1) は不変", async () => {
  const bad = await runWith("r", 'y <- c(a "=" 1)\nz <- names(y)');
  assert.ok(errOf(bad));
  assert.deepEqual(varsOf(bad), []);
  const ok = await runWith("r", "y <- c(a = 1)\nz <- names(y)");
  assert.equal(errOf(ok), null);
  assert.deepEqual(varsOf(ok)[0].z, ["a"]);
});
