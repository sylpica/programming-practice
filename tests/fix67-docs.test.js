// 修正バッチ67（文書レーン）回帰テスト：第23試行（conv-r24）で確定した
// 文書・説明系の欠陥3件（DOCS-R24-01／DOCS-R24-02／IJ-R24-01）の文面是正を固定する。
//
//  [F67-1] DOCS-R24-01：DEVELOPMENT.md「未実施の検証」節の現在形主張が
//          現行の到達点（収束試行は第23試行まで実施・修正バッチ67まで適用済み）
//          と一致し、旧文（第21試行／バッチ65、第23試行／バッチ66）が残っていないこと。
//          ※期待文はバッチ67の記録追随でバッチ66→67へ進めた（RG-1002）。
//          ※期待文は収束後の記録工程（修正バッチ108）で第35試行・バッチ107→
//            第36試行・バッチ108へ進めた（RG-1526）。
//  [F67-2] DOCS-R24-02：index.html の共通制限文に、擬似言語は解析1.2秒の
//          制限ではなく決定的な実行回数の予算で打ち切る旨の例外が併記され、
//          他種向けの「解析1.2秒の制限」自体は残っていること。
//  [F67-3] IJ-R24-01：ImageJ の Array.deleteValue の説明文が完全一致削除の
//          記述であり、「value を含む」（部分一致）という旧文が残っていないこと。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("fix67-docs F67-1 (DOCS-R24-01): DEVELOPMENT.md 未実施の検証節の現在形主張が第36試行・バッチ108に追随している", () => {
  const dev = read("docs/DEVELOPMENT.md");
  assert.ok(
    dev.includes("収束試行は第36試行まで実施し、修正バッチ108までを適用済み"),
    "現行の到達点（第36試行まで実施・バッチ108まで適用済み）の記述がない",
  );
  assert.ok(
    !dev.includes("収束試行は第35試行まで実施し、修正バッチ107までを適用済み"),
    "旧文（第35試行まで実施・バッチ107まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第33試行まで実施し、修正バッチ105までを適用済み"),
    "旧文（第33試行まで実施・バッチ105まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第32試行まで実施し、修正バッチ104までを適用済み"),
    "旧文（第32試行まで実施・バッチ104まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第32試行まで実施し、修正バッチ103までを適用済み"),
    "旧文（第32試行まで実施・バッチ103まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第32試行まで実施し、修正バッチ101までを適用済み"),
    "旧文（第32試行まで実施・バッチ101まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第32試行まで実施し、修正バッチ96までを適用済み"),
    "旧文（第32試行まで実施・バッチ96まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第31試行まで実施し、集中ラウンドF19と修正バッチ94までを適用済み"),
    "旧文（第31試行まで実施・集中ラウンドF19とバッチ94まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第31試行まで実施し、集中ラウンドF12と修正バッチ87までを適用済み"),
    "旧文（第31試行まで実施・集中ラウンドF12とバッチ87まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第31試行まで実施し、集中ラウンドF11と修正バッチ86までを適用済み"),
    "旧文（第31試行まで実施・集中ラウンドF11とバッチ86まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第31試行まで実施し、集中ラウンドF9と修正バッチ84までを適用済み"),
    "旧文（第31試行まで実施・集中ラウンドF9とバッチ84まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第31試行まで実施し、集中ラウンドF8と修正バッチ83までを適用済み"),
    "旧文（第31試行まで実施・集中ラウンドF8とバッチ83まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第31試行まで実施し、集中ラウンドF7と修正バッチ82までを適用済み"),
    "旧文（第31試行まで実施・集中ラウンドF7とバッチ82まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第31試行まで実施し、集中ラウンドF1と修正バッチ76までを適用済み"),
    "旧文（第31試行まで実施・集中ラウンドF1とバッチ76まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第21試行まで実施し、修正バッチ65までを適用済み"),
    "旧文（第21試行まで実施・バッチ65まで適用済み）が残っている",
  );
  assert.ok(
    !dev.includes("収束試行は第23試行まで実施し、修正バッチ66までを適用済み"),
    "旧文（第23試行まで実施・バッチ66まで適用済み）が残っている",
  );
});

test("fix67-docs F67-2 (DOCS-R24-02): index.html の制限文に擬似言語の決定的予算の例外が併記されている", () => {
  const html = read("index.html");
  assert.ok(
    html.includes("解析1.2秒の制限があります"),
    "他15種類向けの「解析1.2秒の制限」の記述が消えている",
  );
  assert.ok(
    html.includes("擬似言語は解析時間による制限ではなく、決定的な実行回数の予算で打ち切ります"),
    "擬似言語の例外（決定的な実行回数の予算）の併記がない",
  );
});

test("fix67-docs F67-3 (IJ-R24-01): Array.deleteValue の説明文が完全一致削除の記述になっている", async () => {
  const mod = await import(
    new URL("../js/types/imagej/reference-advanced.js", import.meta.url)
  );
  const items = mod.referenceAdvanced;
  assert.ok(Array.isArray(items), "referenceAdvanced の項目一覧を取得できない");
  const item = items.find((entry) => entry.name === "Array.deleteValue");
  assert.ok(item, "Array.deleteValue の項目が見つからない");
  assert.ok(
    item.description.includes("完全に一致する"),
    "説明文が完全一致削除の記述になっていない: " + item.description,
  );
  assert.ok(
    !item.description.includes("value を含む"),
    "旧文（value を含む＝部分一致）が残っている: " + item.description,
  );
});
