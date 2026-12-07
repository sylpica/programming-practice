// R-PMATCH バッチ76 回帰テスト
// 対象（集中ラウンド F1 確定分。証跡 work/focus-f1-evidence/R-PMATCH.md）：
//   F1-R-PMATCH-01 c(数値／論理, NA_complex_) で複素型への強制変換が
//     落ちる（typeof が "double" になり prettyNum の 1.5+0i 化と
//     複素幅が両方欠落）。バッチ75 の NA_CX センチネルは「全要素 NA」
//     の複素幅だけを是正し、混合形の c() 強制は未到達だった。
//   F1-R-PMATCH-02 c(NA_complex_, 文字列) で文字型強制が効かず
//     複素幅を誤適用し、prettyNum(c(NA_complex_, "a")) の第1要素が
//     "[object Object]" になるセンチネル漏出（値の破損）。
//   F1-R-PMATCH-03 複素混合＋big.mark で NA 要素の幅が1字ずれる
//     （preserve.width の幅調整が数値・複素数経路でも発動していた。
//     実 R では幅調整は文字入力の経路だけに存在する）。
// 期待値は全て実 R 4.3.3（本 VM の実体バイナリ）の実測。
// 保持境界（変更しない）：formatC(NA_complex_) は "NA" のまま
// （候補 UC-R-PMATCH-R32-01、統括裁定で保持中）、typeof(NA_complex_)
// 単体は "logical" のまま。
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function ready(id) {
  const d = getDefinition(id);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  const engineModule = loaded?.engineModule;
  if (engineModule && typeof engineModule.applyAdvancedEngine === "function") {
    const hardened = engineModule.applyAdvancedEngine(d, merged);
    if (hardened && hardened !== d) {
      if (typeof hardened.scan === "function") d.scan = hardened.scan;
      if (typeof hardened.simulate === "function") d.simulate = hardened.simulate;
    }
  }
  return d;
}

const d = await ready("r");
const runR = (code) => d.simulate(code, structuredClone(d.model.defaults));
const rVal = async (code) => (await runR(code)).paths[0].vars.x;

// 複素フィールド幅（width=10）の NA：20 空白＋"NA"（全22字）。
const na22 = " ".repeat(20) + "NA";
// width=12 の複素フィールド幅 NA：24 空白＋"NA"（全26字）。
const na26 = " ".repeat(24) + "NA";

describe("fix76-r-pmatch F1-R-PMATCH-01 数値／論理＋NA_complex_ の複素強制", () => {
  it("typeof が実 R どおり complex になる（実測：typeof(c(1.5, NA_complex_)) は \"complex\"）", async () => {
    assert.equal(await rVal("x <- typeof(c(1.5, NA_complex_))"), "complex");
    assert.equal(await rVal("x <- typeof(c(TRUE, NA_complex_))"), "complex");
    assert.equal(await rVal("x <- typeof(c(1.5, NA_real_, NA_complex_))"), "complex");
    assert.equal(await rVal("x <- class(c(1.5, NA_complex_))"), "complex");
  });
  it("prettyNum が 1.5+0i 化と複素幅を両方付ける（実測：要素は共に長さ22）", async () => {
    assert.deepEqual(await rVal("x <- prettyNum(c(1.5, NA_complex_), width=10)"), [
      "       1.5+         0i",
      na22,
    ]);
    // 論理要素は 1+0i へ強制される（実測）。
    assert.deepEqual(await rVal("x <- prettyNum(c(TRUE, NA_complex_), width=10)"), [
      "         1+         0i",
      na22,
    ]);
    // 変数経由でも同じ（センチネルは値として保持される）。
    assert.deepEqual(
      await rVal("z <- NA_complex_\nx <- prettyNum(c(1.5, z), width=10)"),
      ["       1.5+         0i", na22],
    );
  });
  it("バッチ75 の全 NA 形・宣言範囲は不変", async () => {
    assert.deepEqual(await rVal("x <- prettyNum(c(NA, NA_complex_), width=10)"), [
      na22,
      na22,
    ]);
    assert.deepEqual(
      await rVal("x <- prettyNum(c(1.5+2.5i, NA_complex_), width=10)"),
      ["       1.5+       2.5i", na22],
    );
    assert.equal(await rVal("x <- typeof(c(NA_complex_, NA_real_))"), "complex");
  });
});

describe("fix76-r-pmatch F1-R-PMATCH-02 NA_complex_＋文字列の文字型強制", () => {
  it("typeof が実 R どおり character になる", async () => {
    assert.equal(await rVal('x <- typeof(c(NA_complex_, "a"))'), "character");
    assert.equal(
      await rVal("x <- typeof(c(NA_complex_, NA_character_))"),
      "character",
    );
  });
  it("prettyNum でセンチネルが漏出せず NA のまま残る（実測：要素は NA_character_）", async () => {
    // "[object Object]" の漏出が消え、文字型 NA の正規表現
    // （NA センチネル）になる。対照 c(NA_character_, "a") と同一。
    assert.deepEqual(await rVal('x <- prettyNum(c(NA_complex_, "a"), width=10)'), [
      { kind: "NA" },
      "a",
    ]);
    assert.deepEqual(await rVal('x <- prettyNum(c(NA_character_, "a"), width=10)'), [
      { kind: "NA" },
      "a",
    ]);
    assert.deepEqual(await rVal('x <- c(NA_complex_, "a")'), [{ kind: "NA" }, "a"]);
  });
  it("全 NA の文字型ベクトルに複素幅を付けない（実測：is.na は共に TRUE）", async () => {
    assert.deepEqual(
      await rVal("x <- is.na(prettyNum(c(NA_complex_, NA_character_), width=10))"),
      [true, true],
    );
    assert.deepEqual(
      await rVal("x <- prettyNum(c(NA_complex_, NA_character_), width=10)"),
      [{ kind: "NA" }, { kind: "NA" }],
    );
  });
});

describe("fix76-r-pmatch F1-R-PMATCH-03 複素混合＋マークでの preserve.width 不発", () => {
  // 実測（実 R 4.3.3）：値要素27字／NA要素26字。preserve.width の
  // 既定形・individual 形・none 形のいずれでも同じ。
  const expected = ["    12,345.68+         9.1i", na26];
  it("big.mark ありで NA 要素が値要素の成長に引きずられない", async () => {
    assert.deepEqual(
      await rVal(
        'x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, big.mark=",")',
      ),
      expected,
    );
    assert.deepEqual(
      await rVal(
        'x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, big.mark=",", preserve.width="individual")',
      ),
      expected,
    );
    assert.deepEqual(
      await rVal(
        'x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, big.mark=",", preserve.width="common")',
      ),
      expected,
    );
    assert.deepEqual(
      await rVal(
        'x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, big.mark=",", preserve.width="none")',
      ),
      expected,
    );
  });
  // 注：複素数経路の small.mark 自体は本バッチの対象外（NA_complex_
  // を含まない複素ベクトルでもアプリは small.mark を付けない既存
  // 挙動があり、F1-R-PMATCH-03 の証跡は big.mark 形のみ。実測の
  // 切り分けは REPORT.md に記録）。
  it("trim=TRUE は従来どおり成長分だけ削る（実測：値要素26字）", async () => {
    assert.deepEqual(
      await rVal(
        'x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, big.mark=",", trim=TRUE)',
      ),
      ["   12,345.68+         9.1i", na26],
    );
  });
  it("数値経路でも preserve.width は不発（同一機構・実測）", async () => {
    // 実測：prettyNum(c(12345.678, 1), big.mark=",") は "1" を
    // 9字へ詰めない。NA 形も値要素13字／NA要素12字で不変。
    assert.deepEqual(await rVal('x <- prettyNum(c(12345.678, 1), big.mark=",")'), [
      "12,345.68",
      "1",
    ]);
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678, NA), width=12, big.mark=",")'),
      ["    12,345.68", "          NA"],
    );
    assert.deepEqual(
      await rVal(
        'x <- prettyNum(c(12345.678, NA), width=12, big.mark=",", preserve.width="individual")',
      ),
      ["    12,345.68", "          NA"],
    );
  });
  it("文字入力の preserve.width は従来どおり効く（実測：common は詰める）", async () => {
    assert.deepEqual(await rVal('x <- prettyNum(c("12345.68", "1"), big.mark=",")'), [
      "12,345.68",
      "        1",
    ]);
    assert.deepEqual(
      await rVal(
        'x <- prettyNum(c("12345.68", "1"), big.mark=",", preserve.width="individual")',
      ),
      ["12,345.68", "1"],
    );
  });
  it("big.mark なしの対照は不変（バッチ75 で一致済み）", async () => {
    assert.deepEqual(
      await rVal("x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12)"),
      ["    12345.68+         9.1i", na26],
    );
  });
});

describe("fix76-r-pmatch 保持境界（統括裁定で変更しない項目）", () => {
  it("formatC(NA_complex_) は \"NA\" のまま（UC-R-PMATCH-R32-01）", async () => {
    assert.deepEqual(await rVal("x <- formatC(NA_complex_)"), ["NA"]);
  });
  it("typeof(NA_complex_) 単体は \"logical\" のまま", async () => {
    assert.equal(await rVal("x <- typeof(NA_complex_)"), "logical");
  });
});
