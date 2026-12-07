// 修正バッチ105 クラスタB：文面家族。
// adjud 8件（float 注意の誤記5件・スマートポインタ提示2件・
// filesystem::permissions 説明1件）と FREF3 2件（訳語・caution 誤配置）。
// グループ粒度で確認した：float 注意文を持つ75件のうち整数返却は
// 5件のみ、<memory> 69件・<filesystem> 58件を全件走査した。
import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceAdvanced as cpp1 } from "../js/types/cpp/reference-advanced-part1.js";
import { referenceAdvanced as cpp2 } from "../js/types/cpp/reference-advanced-part2.js";
import { referenceAdvanced as csAdv } from "../js/types/csharp/reference-advanced.js";

const cpp = [...cpp1, ...cpp2];
const byName = (arr, name) => arr.find((r) => r.name === name);

test("adjud: 整数返却の float 版5件は caution が整数返却に是正されている", () => {
  for (const name of ["std::ilogbf", "std::lrintf", "std::llrintf", "std::lroundf", "std::llroundf"]) {
    const r = byName(cpp, name);
    assert.ok(r, name);
    assert.equal(
      r.caution,
      "float 版は引数を float 精度に丸めてから計算し、結果は整数型で返します",
      name,
    );
  }
});

test("adjud: float 返却群70件の caution は従来文面のまま（グループ確認）", () => {
  const phrase = "結果も float 精度に丸めて返します";
  const withPhrase = cpp.filter((r) => (r.caution || "").includes(phrase));
  assert.equal(withPhrase.length, 70);
  const intRet = ["std::ilogbf", "std::lrintf", "std::llrintf", "std::lroundf", "std::llroundf"];
  for (const r of withPhrase) assert.ok(!intRet.includes(r.name), r.name);
});

test("adjud: make_unique／unique_ptr は主要形の syntax を提示する", () => {
  assert.equal(
    byName(cpp, "std::make_unique").syntax,
    "template< class T, class... Args > unique_ptr<T> make_unique(Args&&... args);",
  );
  assert.equal(
    byName(cpp, "std::unique_ptr").syntax,
    "template < class T, class Deleter = std::default_delete<T> > class unique_ptr;",
  );
});

test("adjud: filesystem::permissions は変更専用の説明になっている", () => {
  assert.equal(
    byName(cpp, "std::filesystem::permissions").description,
    "ファイルのパーミッションを変更する関数（取得は status が返す file_status の permissions() で行う）。",
  );
  // グループ確認：取得・変更の双方がある項目は従来どおり。
  assert.match(byName(cpp, "std::filesystem::current_path").description, /取得・変更/);
  assert.match(byName(cpp, "std::filesystem::last_write_time").description, /取得・設定/);
});

test("FREF3-P3-1: indirect_strict_weak_order の訳語は厳密弱順序", () => {
  const r = byName(cpp, "std::indirect_strict_weak_order");
  assert.match(r.description, /厳密弱順序/);
  assert.doesNotMatch(r.description, /狭義/);
  // カタログ全体でも「狭義」の出現は0件。
  assert.equal(cpp.filter((x) => JSON.stringify(x).includes("狭義")).length, 0);
  // 同画面の std::strict_weak_order と表記が揃う。
  assert.match(byName(cpp, "std::strict_weak_order").description, /厳密弱順序/);
});

test("FREF3-P3-2: 64ビット境界値の caution は UInt64.MaxValue 側にある", () => {
  assert.equal(
    byName(csAdv, "UInt64.MaxValue").caution,
    "UInt64.MaxValue は64ビット境界値のため未確定値として返ります。",
  );
  assert.equal(byName(csAdv, "UInt64.MinValue").caution, "");
});
