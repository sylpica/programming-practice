import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { referenceAdvanced } from "../js/types/python/reference-advanced-abc.js";
import { TEMPLATES } from "../js/types/python/templates.js";
import { sourceTemplates } from "../js/types/imagej/templates-data.js";

// 修正バッチ73 pyref-g09 レーンの回帰テスト
// （PYREF-A-R30-01／G09-R30-01／G09-R30-02：文面是正3件）。
// 期待文面は証跡 conv-r30-evidence（PYREF-A.md §1、G-09.md §1）と
// 現行エンジン実走（impl-advanced-abc.js の registerImpl、
// tests/fix72-pytype.test.js の R29-01 群）で裏付けた。

const byName = (name) => referenceAdvanced.find((r) => r.name === name);

test("PYREF-A-R30-01: abc.ABCMeta.register の文面が現行挙動（ユーザー定義クラス・組み込み型にも登録が効く）に一致する", () => {
  const item = byName("abc.ABCMeta.register");
  assert.ok(item, "abc.ABCMeta.register 項目が存在する");
  assert.equal(item.status, "supported");
  // 旧来の制限主張（ネイティブクラスのみ・基盤外・診断表示）が残っていない
  assert.ok(!item.description.includes("ネイティブクラスへの登録のみ"), item.description);
  assert.ok(!item.description.includes("のみ再現"), item.description);
  assert.ok(!item.caution.includes("基盤外"), item.caution);
  assert.ok(!item.caution.includes("ユーザー定義クラスへの register"), item.caution);
  // 現行挙動の明記：対象範囲と isinstance／issubclass への反映
  assert.ok(item.description.includes("ユーザー定義クラス"), item.description);
  assert.ok(item.description.includes("組み込み型"), item.description);
  assert.ok(item.description.includes("isinstance"), item.description);
  assert.ok(item.description.includes("issubclass"), item.description);
  // 型でない引数は TypeError、診断は確定しない引数の場合のみ
  assert.ok(item.caution.includes("TypeError"), item.caution);
  assert.ok(item.caution.includes("確定しない場合のみ診断"), item.caution);
  // example は現行どおり成立するため不変
  assert.ok(item.example.includes("ABC.register(UserDict)"), item.example);
});

test("PYREF-A-R30-01: abc.ABC の文面から「ネイティブクラスに対してのみ」が除かれ、対象外の caution は不変", () => {
  const item = byName("abc.ABC");
  assert.ok(item, "abc.ABC 項目が存在する");
  assert.ok(!item.description.includes("ネイティブクラスに対してのみ"), item.description);
  assert.ok(item.description.includes("ユーザー定義クラス"), item.description);
  assert.ok(item.description.includes("組み込み型"), item.description);
  // 継承による抽象性強制の caution は別主張であり対象外（変えない）
  assert.equal(item.caution, "ユーザー定義クラスの継承による抽象性の強制は基盤外。");
});

test("PYREF-A-R30-01: abc リファレンス内に register＋制限表現（のみ再現／基盤外／に対してのみ）の同型文面が残存しない", () => {
  for (const item of referenceAdvanced) {
    for (const field of ["description", "caution"]) {
      const text = item[field] || "";
      if (!text.includes("register")) continue;
      assert.ok(!text.includes("のみ再現"), `${item.name} ${field}: ${text}`);
      assert.ok(!text.includes("基盤外"), `${item.name} ${field}: ${text}`);
      assert.ok(!text.includes("に対してのみ"), `${item.name} ${field}: ${text}`);
    }
  }
  const raw = readFileSync(new URL("../js/types/python/reference-advanced-abc.js", import.meta.url), "utf8");
  assert.ok(!raw.includes("このエンジンではネイティブクラスへの登録のみ再現する"));
  assert.ok(!raw.includes("組み込み値・ユーザー定義クラスへの register は基盤外"));
  assert.ok(!raw.includes("（ネイティブクラスに対してのみ）"));
});

test("G09-R30-01: ImageJ「雛形：ROI Manager の全ROIを測定」の prep にコードによる作成経路の一文がある", () => {
  const tpl = sourceTemplates.find((t) => t.name === "雛形：ROI Manager の全ROIを測定");
  assert.ok(tpl, "対象テンプレートが存在する");
  assert.ok(tpl.prep.includes("ROI Manager に複数の ROI を登録しておく"), tpl.prep);
  assert.ok(tpl.prep.includes('makeRectangle(x, y, width, height) で ROI を作って roiManager("add") で登録する'), tpl.prep);
  // guide／tries／code は不変（先頭で固定）
  assert.ok(tpl.guide[0].startsWith("ROI Manager に登録された全 ROI を1つずつ選択して測定する型です"), tpl.guide[0]);
  assert.ok(tpl.code.startsWith("// ROI Manager に登録した全ROIを順に測定する"), tpl.code);
});

test("G09-R30-02: Python tpl-csv の explain が単一モードの実態に一致し、課題本体・コードは不変（バッチ74 BROWSER-R31-01 で反転）", () => {
  const tpl = TEMPLATES.find((t) => t.id === "tpl-csv");
  assert.ok(tpl, "tpl-csv が存在する");
  // バッチ73の「高度モードでのみ。この基礎モードでは import csv は未対応です」は実 UI と逆転していた
  // （現行 UI は単一モードで import csv が正常動作する。第30試行の統括裁定4／BROWSER-R31-01）。
  // バッチ74で文面を実態へ是正したため、本ピンは是正後文面を固定する方向へ反転させた。
  assert.ok(tpl.explain.includes("csv モジュールで解析する形もできますが"), tpl.explain);
  assert.ok(!tpl.explain.includes("高度モードでのみ"), tpl.explain);
  assert.ok(!tpl.explain.includes("import csv は未対応"), tpl.explain);
  // 課題本体・コードは変えない
  assert.ok(tpl.code.startsWith('rows = [{"month": "1", "sales": "120"}'), tpl.code);
  assert.equal(tpl.expected, "売上合計: 360");
  // 対照の tpl-fileio の未対応明示は不変
  const fileio = TEMPLATES.find((t) => t.id === "tpl-fileio");
  assert.ok(fileio.explain.includes("実ファイルのopenやwithは未対応です"), fileio.explain);
});
