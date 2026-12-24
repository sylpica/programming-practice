import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { getDefinition } from "../js/types/registry.js";
import { REF_LEVELS } from "../js/core/ref-levels-data.js";

// レベル表（js/core/ref-levels-data.js）の再生成漏れ検出ピン
// （PYREF-A-R16-01 ≡ CATALOG-R16-01 の是正）。
//
// 数値の正本は再生成手順そのもの：
//   node scripts/build-ref-levels.mjs           … 表を再生成する
//   node scripts/build-ref-levels.mjs --measure … 件数だけを再導出する
// このテストは --measure の再導出（全種類の基礎／合成／L2／L3 件数）と
// 格納済み REF_LEVELS を突き合わせる。カタログを変更したのに表を
// 再生成し忘れると、件数がずれてこのテストが落ちる。
// 実行には数分かかる（全種類の高度カタログを読み直すため）。
//
// 確定値（バッチ59で再生成した時点）: L1 1,407／L2 2,507／L3 26,293／全 30,207。
// カタログを意図的に変更する場合は、表の再生成とこのテストの確定値を
// 同じ変更で更新すること。

const SCRIPT = fileURLToPath(new URL("../scripts/build-ref-levels.mjs", import.meta.url));

function measure() {
  const out = execFileSync(process.execPath, [SCRIPT, "--measure"], {
    encoding: "utf8",
    // バッチ72裁定（UC-G01-R29-02 申し送り）：制限を 900 秒から 1800 秒へ
    // 引き上げ。単体実測 501.8〜505.9 秒（R 277 秒／C++ 197 秒が律速）に対し
    // 900 秒では余裕が 1.23〜1.78 倍しかなく、負荷下で ETIMEDOUT フレークが
    // 観測済み（第27試行 UTC ゲート・第28試行 E-07）。検査内容は不変。
    timeout: 1_800_000,
    maxBuffer: 16 * 1024 * 1024,
  });
  const perType = {};
  let total = null;
  for (const line of out.split("\n")) {
    let m = line.match(/^(\w+): 基礎 (\d+)／合成 (\d+)／L2 (\d+)／L3 (\d+)/);
    if (m) {
      perType[m[1]] = { base: +m[2], all: +m[3], l2: +m[4], l3: +m[5] };
      continue;
    }
    m = line.match(/^合計: L1 (\d+)／L2 (\d+)／L3 (\d+)／全 (\d+)/);
    if (m) total = { l1: +m[1], l2: +m[2], l3: +m[3], all: +m[4] };
  }
  assert.ok(total, "--measure の合計行が読める");
  return { perType, total };
}

test("レベル表が再導出（--measure）と一致する", { timeout: 1_800_000 }, () => {
  const { perType, total } = measure();
  // 確定値ピン（再生成時点の総数）
  // 修正バッチ60前提更新：inspect 3型14件の新設に伴い正規生成経路で
  // 再生成し、L2 +3／L3 +11（総数 30,207→30,221）。
  // 修正バッチ61前提更新：inspect 関数2件（unsupported）の新設に伴い再生成し、
  // L3 +2（総数 30,221→30,223。L1／L2 の格納リスト自体はバイト不変）。
  // FIX95-A2F 前提更新：R33-15 是正で javascript の4項目が L2→L3 へ移動
  // （L2 91→87／L3 398→402）し、さらに Date.prototype.* 41件の
  // unsupported 化で javascript 種別の内訳が確定したため、正規生成経路で
  // 再生成した（総数 30,223 は不変、L2 −4／L3 +4）。
  // 修正バッチ100前提更新：prose 群(b) の改名で cpp の4項目が解決可能に
  // なり L3→L2 へ移動したため、正規生成経路で再生成した
  // （総数 30,224 は不変、L2 +4／L3 −4）。
  // 修正バッチ101前提更新：A2b 是正（cpp reference-advanced-part1〜4 の
  // #define 項目93件の name から std:: 接頭辞を除去）で cpp の6項目
  // （ATOMIC_FLAG_INIT／L_tmpnam／MB_LEN_MAX／SIGINT／TIME_UTC／
  // math_errhandling）の素名参照が解決可能になり L3→L2 へ移動したため、
  // 正規生成経路で再生成した（総数 30,224 は不変、L2 +6／L3 −6）。
  // 修正バッチ185前提更新：JavaScript 基礎カタログへグラフ描画関数3件
  // （lineChart／scatterChart／barChart）を追加したため、正規生成経路で
  // 再生成した（総数 30,227、L1 +3、L2／L3 不変）。
  assert.deepEqual(total, { l1: 1410, l2: 2516, l3: 26301, all: 30227 });
  // 種類ごとに、格納済みの l1／l2 件数が再導出と一致する
  let sumL1 = 0;
  let sumL2 = 0;
  for (const [id, lv] of Object.entries(REF_LEVELS)) {
    const mt = perType[id];
    assert.ok(mt, `再導出に種類 ${id} がある`);
    assert.equal(lv.l1.length, mt.base, `${id}: l1 件数が再導出と一致`);
    assert.equal(lv.l2.length, mt.l2, `${id}: l2 件数が再導出と一致`);
    sumL1 += lv.l1.length;
    sumL2 += lv.l2.length;
  }
  assert.equal(sumL1, total.l1, "L1 合計が一致");
  assert.equal(sumL2, total.l2, "L2 合計が一致");
  assert.equal(total.all - total.l1 - total.l2, total.l3, "L3 = 全 − L1 − L2");
});

test("python の L1 は基礎カタログの名前に一致し、バッチ58の9項目が L2 に入っている", () => {
  const py = getDefinition("python");
  const baseNames = [...new Set((py.reference || []).map((r) => r.name))].sort();
  assert.deepEqual([...new Set(REF_LEVELS.python.l1)].sort(), baseNames);
  // l1 と l2 は重ならない
  const l1 = new Set(REF_LEVELS.python.l1);
  assert.ok(REF_LEVELS.python.l2.every((n) => !l1.has(n)), "l1 と l2 は互いに素");
  // バッチ58でカタログへ増えたのに旧表では L3 に落ちていた9項目
  for (const name of [
    "datetime.date.isocalendar",
    "decimal.Decimal.as_tuple",
    "difflib.SequenceMatcher.find_longest_match",
    "inspect.ArgInfo",
    "inspect.FullArgSpec",
    "os.times_result",
    "os.times_result.elapsed",
    "os.times_result.user",
    "statistics.linear_regression",
  ]) {
    assert.ok(REF_LEVELS.python.l2.includes(name), `${name} が python の L2 にある`);
  }
  assert.equal(REF_LEVELS.python.l2.length, 626, "python の L2 は 626 件（バッチ60で inspect 本体3件が加わり 623→626）");
});
