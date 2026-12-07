// R-PMATCH バッチ77 回帰テスト
// 対象（集中ラウンド F2 確定分。証跡 work/focus-f2-evidence/R-PMATCH.md §2）：
//   F2-R-PMATCH-01（P3）：prettyNum の複素経路で marks が不発／停止する。
//   形態(1) width あり形は small.mark を無言で落とす誤値返却、
//   形態(2) width なし形は marks 指定で「複素数形式の文字列は
//   未対応です」と不整合に停止していた。実 R 4.3.3 の prettyNum は
//   複素分岐で各要素を実部／符号／虚部へ分割し、実部・虚部の双方へ
//   通常パス（marks／decimal.mark／zero.print／drop0trailing）を
//   再帰適用する。是正は prettyNum の複素経路のみ（formatC の複素
//   経路は実 R・アプリとも全形式で停止するため対象外）。
// 期待値は全て実 R 4.3.3（本 VM の実体バイナリ）の実測
// （F2 の S群26件＋H群6件、および同一機構の一般形プローブ）。
// 保持境界（変更しない）：UC-R-PMATCH-R32-01／02（formatC 型付き NA
// の開示済み限界、digits=numeric(0) の停止文言差）、formatC 複素入力
// の停止文言差（F2 §3 の新規候補・観察）。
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
const rMsg = async (code) => {
  const r = await runR(code);
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (typeof e === "string" ? e : (e.message ?? null));
};

// width=12 の複素フィールド幅 NA：24 空白＋"NA"（全26字）。
const na26 = " ".repeat(24) + "NA";
// width=10 の複素フィールド幅 NA：20 空白＋"NA"（全22字）。
const na22 = " ".repeat(20) + "NA";

describe("fix77-r-pmatch F2-R-PMATCH-01 形態(2) width なし形＝不整合停止の解消", () => {
  it("small.mark が実部・虚部の双方へ small.interval 間隔で入る（S02／S19／S07）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, small.mark="_", small.interval=1)'),
      ["12345.6_8+9.1i"],
    );
    // interval=2 では双方の小数部が2桁間隔になる（実測 S19）。
    assert.deepEqual(
      await rVal('x <- prettyNum(0.123456+0.7891i, small.mark="_", small.interval=2)'),
      ["0.12_34_56+0.78_91i"],
    );
    // 複数要素でも要素ごとに適用される（実測 S07）。
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, 1.25+0.5i), small.mark="_", small.interval=1)'),
      ["12345.6_8+9.1i", "1.2_5+0.5i"],
    );
  });
  it("実 R でもマークが現れない形は停止せず無変更で返る（S01／S03／S20／S23／S24）", async () => {
    // 既定 interval=5 では小数部2桁にマークは現れない（実測 S01）。
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, small.mark="_")'),
      ["12345.68+9.1i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, small.mark="_", small.interval=2)'),
      ["12345.68+9.1i"],
    );
    // interval=3 でも表示桁（小数部2桁）に達しない（実測 S20）。
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.123456i, small.mark="_", small.interval=3)'),
      ["12345.68+9.12i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(1.5+2.5i, small.mark="_", small.interval=1)'),
      ["1.5+2.5i"],
    );
    // z_prec_r の合同精度で小数部が消える形（実測 S24）。
    assert.deepEqual(
      await rVal('x <- prettyNum(1234567.891+2.5i, small.mark="_", small.interval=1)'),
      ["1234568+2i"],
    );
  });
  it("big.mark 単独・big＋small 併用も width なしで適用される（H01／S09／S12）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, big.mark=",")'),
      ["12,345.68+9.1i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, big.mark=",", small.mark="_", small.interval=1)'),
      ["12,345.6_8+9.1i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, NA_complex_), big.mark=",", small.mark="_", small.interval=1)'),
      ["12,345.6_8+9.1i", "NA"],
    );
    // 数値との混合ベクトルは複素へ強制されてから整形される（実測 H04）。
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, 1.5), big.mark=",")'),
      ["12,345.68+9.1i", "1.5+0i"],
    );
  });
  it("NA 混合・mark 文字・decimal.mark の各変種（S05／S25／S26）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, NA_complex_), small.mark="_", small.interval=1)'),
      ["12345.6_8+9.1i", "NA"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, small.mark=" ", small.interval=1)'),
      ["12345.6 8+9.1i"],
    );
    // decimal.mark の置換も実部・虚部双方に及ぶ（実測 S26）。
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, decimal.mark=",", small.mark="_", small.interval=1)'),
      ["12345,6_8+9,1i"],
    );
    // decimal.mark 単独指定でも双方が置換される（実測：format 段の
    // 描画マークが decimal.mark のため）。
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, decimal.mark=",")'),
      ["12345,68+9,1i"],
    );
  });
  it("preserve.width／trim 併用でも marks が適用される（S21／S22）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, small.mark="_", small.interval=1, preserve.width="individual")'),
      ["12345.6_8+9.1i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, small.mark="_", small.interval=1, trim=TRUE)'),
      ["12345.6_8+9.1i"],
    );
  });
  it("負の実部・虚部と科学表記でも分割が正しい（実測一般形）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678-9.1i, small.mark="_", small.interval=1)'),
      ["12345.6_8-9.1i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(-12345.678-9.123i, big.mark=",", small.mark="_", small.interval=1)'),
      ["-12,345.6_8-9.1_2i"],
    );
    // 科学表記では仮数部の小数部と指数の数字列にも small.mark が
    // 入る（実 R の通常パス再帰どおり。実測）。
    assert.deepEqual(
      await rVal('x <- prettyNum(1.23456789e15+2.5i, small.mark="_", small.interval=1)'),
      ["1.2_3_4_5_6_8_e+1_5+0e+00i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(1e20+1e20i, big.mark=",", small.mark="_", small.interval=1)'),
      ["1e+20+1e+20i"],
    );
    // 虚部が NaN の要素は分割できないため無変更（実測）。
    assert.deepEqual(
      await rVal('x <- prettyNum(complex(real=12345.678, imaginary=NaN), small.mark="_", small.interval=1)'),
      ["12345.68+NaNi"],
    );
  });
  it("big.interval／big.mark=\".\"＋decimal.mark=\",\" の併用も双方へ効く（フィニッシャー追加実測）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(1234567.891+1234.5678i, big.mark=",", big.interval=2, small.mark="_", small.interval=2)'),
      ["1,23,45,68+12,35i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, decimal.mark=",", big.mark=".", small.mark="_", small.interval=1)'),
      ["12.345,6_8+9,1i"],
    );
  });
  it("drop0trailing／zero.print も複素分岐の再帰で効く（実測一般形）", async () => {
    assert.deepEqual(
      await rVal("x <- prettyNum(1.500+2.500i, drop0trailing=TRUE)"),
      ["1.5+2.5i"],
    );
    assert.deepEqual(
      await rVal("x <- prettyNum(12345.600+9.100i, drop0trailing=TRUE)"),
      ["12345.6+9.1i"],
    );
    // zero.print は実部・虚部の 0 が各部分で置換される（実測）。
    assert.deepEqual(
      await rVal('x <- prettyNum(0+0i, zero.print="*", small.mark="_", small.interval=1)'),
      ["*+*i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(1.5+0i, zero.print="*", big.mark=",")'),
      ["1.5+*i"],
    );
  });
});

describe("fix77-r-pmatch F2-R-PMATCH-01 形態(1) width あり形＝small.mark の無言脱落の解消", () => {
  it("width ありでも small.mark が付く（S04／S06）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, small.mark="_", small.interval=1)'),
      ["    12345.6_8+         9.1i", na26],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, width=12, small.mark="_", small.interval=1)'),
      ["    12345.6_8+         9.1i"],
    );
  });
  it("複数要素・big＋small 併用・NA 混合（S08／S10／S11）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, 1.25+0.5i), width=15, small.mark="_", small.interval=1)'),
      [
        "       12345.6_8+            9.1i",
        "           1.2_5+            0.5i",
      ],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, width=15, big.mark=",", small.mark="_", small.interval=1)'),
      ["       12,345.6_8+            9.1i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, big.mark=",", small.mark="_", small.interval=1)'),
      ["    12,345.6_8+         9.1i", na26],
    );
  });
  it("trim=TRUE は成長分だけ実部の先行空白を削る（実測一般形）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, small.mark="_", small.interval=1, trim=TRUE)'),
      ["   12345.6_8+         9.1i", na26],
    );
  });
  it("preserve.width=common でも他要素へ引きずられない（実測一般形）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, 1+1i), width=20, small.mark="_", small.interval=1)'),
      [
        "            12345.6_8+                 9.1i",
        "                   1+                   1i",
      ],
    );
  });
});

describe("fix77-r-pmatch 全 NA 複素形と対照経路の保持", () => {
  it("全 NA 複素形はマーク対象が無く従来どおり一致する（S13／S14／S15）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(NA_complex_, small.mark="_", small.interval=1)'),
      ["NA"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(NA_complex_, width=10, small.mark="_", small.interval=1)'),
      [na22],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(c(NA_complex_, NA_complex_), small.mark="_", small.interval=1)'),
      ["NA", "NA"],
    );
  });
  it("数値経路の small.mark は従来どおり正しく動く（S16／S17／S18）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678, small.mark="_", small.interval=1)'),
      ["12345.6_8"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678, width=12, small.mark="_", small.interval=1)'),
      ["    12345.6_8"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678, NA_real_), small.mark="_", small.interval=1)'),
      ["12345.6_8", "NA"],
    );
  });
  it("marks なしの複素形は不変（G28）", async () => {
    assert.deepEqual(await rVal("x <- prettyNum(c(1.5, NA_complex_))"), [
      "1.5+0i",
      "NA",
    ]);
  });
});

describe("fix77-r-pmatch 文字経路の複素形式文字列と is.cmplx（同一機構）", () => {
  it("文字入力でも複素形式は自動判定され双方へ marks が入る（実測）", async () => {
    assert.deepEqual(
      await rVal('x <- prettyNum("12345.678+9.1i", small.mark="_", small.interval=1)'),
      ["12345.6_7_8+9.1i"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum("12345.678+9.1i", big.mark=",")'),
      ["12,345.678+9.1i"],
    );
    // 複素形式を含むベクトルでは、分割できない要素は無変更で
    // 残る（実 R の複素分岐はベクトル単位。実測）。
    assert.deepEqual(
      await rVal('x <- prettyNum(c("1234567+2i", "7654321"), big.mark=",")'),
      ["1,234,567+2i", "7654321"],
    );
    // input.d.mark が "," の文字入力では各部分が "," で分割される。
    assert.deepEqual(
      await rVal('x <- prettyNum("12345,678+9,1i", decimal.mark=".", input.d.mark=",", small.mark="_", small.interval=1)'),
      ["12345.6_7_8+9.1i"],
    );
    // decimal.mark="," 単独（input.d.mark も ","）では分割自体が
    // 起きず無変更（実測。複素入力形との非対称は format 段の有無）。
    assert.deepEqual(
      await rVal('x <- prettyNum("12345.678+9.1i", decimal.mark=",", small.mark="_", small.interval=1)'),
      ["12345.678+9.1i"],
    );
  });
  it("is.cmplx は文字入力でのみ効き、非文字入力では無視される（実 R 4.3.3 実測）", async () => {
    // TRUE で強制しても分割できない文字列は無変更。
    assert.deepEqual(
      await rVal('x <- prettyNum("12345.678", is.cmplx=TRUE, small.mark="_", small.interval=1)'),
      ["12345.678"],
    );
    assert.deepEqual(
      await rVal('x <- prettyNum("12345.678+9.1i", is.cmplx=TRUE, big.mark=",")'),
      ["12,345.678+9.1i"],
    );
    // FALSE では通常パスのまま処理される。
    assert.deepEqual(
      await rVal('x <- prettyNum("12345.678+9.1i", is.cmplx=FALSE, big.mark=",")'),
      ["12,345.678+9.1i"],
    );
    // 数値入力では is.complex(x) が優先し、TRUE でも通常整形。
    assert.deepEqual(
      await rVal('x <- prettyNum(12345, is.cmplx=TRUE, big.mark=",")'),
      ["12,345"],
    );
    // 複素入力に FALSE を付けても複素経路のまま。
    assert.deepEqual(
      await rVal('x <- prettyNum(12345.678+9.1i, is.cmplx=FALSE, big.mark=",")'),
      ["12,345.68+9.1i"],
    );
  });
});

describe("fix77-r-pmatch 保持境界（統括裁定で変更しない項目）", () => {
  it("formatC の複素経路は従来どおり停止する（是正母数外）", async () => {
    assert.equal(
      await rMsg('x <- formatC(12345.678+9.1i, format="g", small.mark="_", small.interval=1)'),
      "unsupported type",
    );
    assert.equal(await rMsg("x <- formatC(NA_complex_)"), null);
    assert.deepEqual(await rVal("x <- formatC(NA_complex_)"), ["NA"]);
  });
  it("RG-1130 の固定範囲（F1-01〜03）は不変", async () => {
    assert.equal(await rVal("x <- typeof(c(1.5, NA_complex_))"), "complex");
    assert.deepEqual(await rVal('x <- prettyNum(c(NA_complex_, "a"), width=10)'), [
      { kind: "NA" },
      "a",
    ]);
    assert.deepEqual(
      await rVal('x <- prettyNum(c(12345.678+9.1i, NA_complex_), width=12, big.mark=",")'),
      ["    12,345.68+         9.1i", na26],
    );
  });
});
