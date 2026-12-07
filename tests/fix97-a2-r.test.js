// バッチ97 A2（F21-PR-01／PR-02、CP0-4 群単位確認）：
// R 定数群の全エントリを実 R 4.3.3 と照合した結果の固定。
// PR-01: NA_* 4件の syntax は自名であること。
// PR-02: Constants 群が掲げる5定数（letters／LETTERS／month.abb／
// month.name／pi）の個別エントリが全て存在すること。
import test from "node:test";
import assert from "node:assert/strict";

const parts = [];
for (let p = 1; p <= 16; p++) {
  const mod = await import(`../js/types/r/reference-advanced-part${p}.js`);
  const arr = Object.values(mod).find((v) => Array.isArray(v));
  if (arr) parts.push(...arr);
}
const byName = (n) => parts.filter((e) => e.name === n);

test("fix97-a2 PR-01: NA_* 4件の syntax は自名（実 R 4.3.3 の型付き定数）", () => {
  for (const n of ["NA_character_", "NA_complex_", "NA_integer_", "NA_real_"]) {
    const es = byName(n);
    assert.equal(es.length, 1, n);
    assert.equal(es[0].syntax, n, `${n} syntax=${es[0].syntax}`);
    assert.ok(es[0].example.includes(n), `${n} example`);
  }
});

test("fix97-a2 PR-01 群確認: 定数群の既存個別エントリは syntax=自名で同種誤記なし", () => {
  for (const n of ["Constants", "LETTERS", "letters", "month.abb", "pi", "p.adjust.methods", ".Machine", ".Platform"]) {
    const es = byName(n);
    assert.equal(es.length, 1, n);
    assert.equal(es[0].syntax, n, `${n} syntax=${es[0].syntax}`);
  }
  // p.adjust.methods の値リストは実 R 4.3.3 の実値と一致
  assert.ok(byName("p.adjust.methods")[0].description.includes('"holm", "hochberg", "hommel", "bonferroni", "BH", "BY", "fdr", "none"'));
});

test("fix97-a2 PR-02: month.name の個別エントリが実 R の値で存在する", () => {
  const es = byName("month.name");
  assert.equal(es.length, 1);
  const e = es[0];
  assert.equal(e.syntax, "month.name");
  assert.equal(e.example, "month.name");
  assert.equal(e.category, "定数");
  assert.equal(e.status, "supported");
  assert.ok(e.description.includes("January") && e.description.includes("December"), e.description);
  // 群の5定数は全て個別エントリを持つ
  for (const n of ["letters", "LETTERS", "month.abb", "month.name", "pi"]) assert.equal(byName(n).length, 1, n);
  // 群エントリは5定数を掲げたまま
  assert.ok(byName("Constants")[0].description.includes("month.name"));
});

test("fix97-a2 隣接の未確定形は未確定のまま（.Machine／.Platform／.Library）", () => {
  for (const n of [".Machine", ".Platform", ".Library"]) {
    const es = byName(n);
    assert.equal(es.length, 1, n);
    assert.equal(es[0].status, "unsupported", n);
  }
});
