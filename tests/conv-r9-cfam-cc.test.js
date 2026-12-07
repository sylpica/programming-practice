// 収束判定ラウンド第8試行（CFAM-CCレーン：C／C++ 専任）の回帰テスト。
// 期待値はすべて実コンパイラ（gcc／g++ 13.3.0、-std=c17／-std=c++23）
// の実走で採取した一次情報に基づく。
// R9-CC-1: 接尾辞なし非10進リテラルの型ラダー欠落。C11 6.4.4.1／
//   C++ [lex.icon] では int → unsigned int → long の順だが、変換層が
//   16進・8進・2進リテラルを10進文字列へ落とす際に基数情報が消え、
//   uint 帯域（2^31〜2^32-1）の値が long（8バイト）と誤判定されて
//   いた（sizeof(0xFFFFFFFF) が 8、(-0x80000000) < 0 が 1、
//   0xFFFFFFFF + 1 の %u 印字が型不一致停止）。transformNumberLiteral
//   で u 接尾辞と同じキャスト形にして型を保持するよう是正。
//   10進リテラルのラダー（int → long、unsigned なし）は不変。
// R9-CC-2: 同一の未確定値同士の比較が値位置で折り畳まれず、
//   baseBinary の説明文が値として漏れていた（printf("%d", r == r)
//   が「実行時に決まる：…」と印字。実測は 1）。条件位置では
//   conditions.js が同一性で折り畳んでいた。semantics.binary の
//   未確定委譲直前に、conditions.js と同じ JSON.stringify 一致で
//   折り畳むよう是正（浮動小数・複素数は NaN の自己比較が偽に
//   なり得るため対象外、独立した2回の rand() は未確定のまま）。
// R9-CC-3: ヌルポインタ定数 0 の初期化・代入が「ポインタ型が一致
//   しません」で停止していた（int *p = 0;／p = 0;／char *s = 0;。
//   比較 p == 0 と NULL マクロは受理していた内部不整合）。cast の
//   ポインタ分岐で、変換対象がリテラル 0 の場合に限り NULL と同じ
//   null として受理するよう是正。変数に保持された 0 は対象外。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { applyAdvancedEngine as applyC } from "../js/types/c/advanced-engine.js";
import { applyAdvancedEngine as applyCpp } from "../js/types/cpp/advanced-engine.js";

const defs = {};
const run = async (lang, code) => {
  if (!defs[lang]) {
    const d = getDefinition(lang);
    await loadAdvanced(d);
    if (lang === "c") applyC(d);
    if (lang === "cpp") applyCpp(d);
    defs[lang] = d;
  }
  const d = defs[lang];
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (lang, code, expected) => {
  const r = await run(lang, code);
  assert.deepEqual(errors(r), [], `${code} -> errors`);
  assert.deepEqual(outputs(r), [expected], code);
};
const expectErr = async (lang, code, pattern) => {
  const r = await run(lang, code);
  const errs = errors(r);
  assert.ok(errs.some((e) => pattern.test(e)), `${code} -> ${errs.join(" | ")}`);
};

const cP = (body) => `#include <stdio.h>\nint main(void){ ${body} return 0; }`;
const cR = (body) => `#include <stdio.h>\n#include <stdlib.h>\nint main(void){ ${body} return 0; }`;
const cppP = (body) => `#include <cstdio>\nint main(){ ${body} return 0; }`;

/* ---- R9-CC-1：非10進リテラルの型ラダー ---- */
test("R9-CC-1a: sizeof(0xFFFFFFFF) は 4（unsigned int）", async () => {
  await expectOut("c", cP(`printf("%zu", sizeof(0xFFFFFFFF));`), "4");
  await expectOut("cpp", cppP(`printf("%zu", sizeof(0xFFFFFFFF));`), "4");
});
test("R9-CC-1b: 帯域下限 0x80000000 と8進・2進形も unsigned int", async () => {
  await expectOut("c", cP(`printf("%zu", sizeof(0x80000000));`), "4");
  await expectOut("c", cP(`printf("%zu", sizeof(037777777777));`), "4");
  await expectOut("c", cP(`printf("%zu", sizeof(0b11111111111111111111111111111111));`), "4");
});
test("R9-CC-1c: (-0x80000000) < 0 は 0（符号なしとして負にならない）", async () => {
  await expectOut("c", cP(`printf("%d", (-0x80000000) < 0);`), "0");
});
test("R9-CC-1d: 0xFFFFFFFF + 1 は %u で 0 に折り返す／%u 印字は値そのもの", async () => {
  await expectOut("c", cP(`printf("%u", 0xFFFFFFFF + 1);`), "0");
  await expectOut("c", cP(`printf("%u", 0xFFFFFFFF);`), "4294967295");
});
test("R9-CC-1e: %lu との型不一致停止は維持（unsigned int は unsigned long でない）", async () => {
  await expectErr("c", cP(`printf("%lu", 0xFFFFFFFF);`), /書式と引数型が一致しません/);
});
test("R9-CC-1f: 10進リテラルと帯域外の型は不変（10進 4294967295 は long=8、0x100000000 は long=8、0x7FFFFFFF は int=4）", async () => {
  await expectOut("c", cP(`printf("%zu", sizeof(4294967295));`), "8");
  await expectOut("c", cP(`printf("%zu", sizeof(0x100000000));`), "8");
  await expectOut("c", cP(`printf("%zu", sizeof(0x7FFFFFFF));`), "4");
});

/* ---- R9-CC-2：同一未確定値の値位置比較 ---- */
test("R9-CC-2a: r == r は値位置でも 1、r != r は 0", async () => {
  await expectOut("c", cR(`int r = rand(); printf("%d", r == r);`), "1");
  await expectOut("c", cR(`int r = rand(); printf("%d", r != r);`), "0");
  await expectOut("cpp", `#include <cstdio>\n#include <cstdlib>\nint main(){ int r = rand(); printf("%d", r == r); return 0; }`, "1");
});
test("R9-CC-2b: 関係演算子も同一性で折り畳む（<,<=,>,>= は 0,1,0,1）", async () => {
  await expectOut("c", cR(`int r = rand(); printf("%d%d%d%d", r < r, r <= r, r > r, r >= r);`), "0101");
});
test("R9-CC-2c: 独立した2回の rand() 比較は未確定のまま（説明文が値になる）", async () => {
  const r = await run("c", cR(`printf("%d", rand() == rand());`));
  assert.deepEqual(errors(r), []);
  assert.match(outputs(r)[0] || "", /実行時に決まる/);
});
test("R9-CC-2d: コピーした変数同士も同一（x == y は 1）、代入した比較結果も使える", async () => {
  await expectOut("c", cR(`int x = rand(); int y = x; printf("%d", x == y);`), "1");
  await expectOut("c", cR(`int r = rand(); int t = (r == r); printf("%d", t + 1);`), "2");
});
test("R9-CC-2e: 条件位置の折り畳みは従来どおり（if (r == r) は真側1パス）", async () => {
  await expectOut("c", cR(`int r = rand(); if (r == r) printf("Y"); else printf("N");`), "Y");
});

/* ---- R9-CC-3：ヌルポインタ定数 0 ---- */
test("R9-CC-3a: int *p = 0; が受理され !p は 1", async () => {
  await expectOut("c", cP(`int *p = 0; printf("%d", !p);`), "1");
  await expectOut("cpp", cppP(`int *p = 0; printf("%d", !p);`), "1");
});
test("R9-CC-3b: p = 0; の代入も受理され if (p) は偽側", async () => {
  await expectOut("c", cP(`int x = 5; int *p = &x; p = 0; if (p) printf("Y"); else printf("N");`), "N");
});
test("R9-CC-3c: char *s = 0; は NULL と等しい／0L 形も受理", async () => {
  await expectOut("c", cP(`char *s = 0; printf("%d", s == NULL);`), "1");
  await expectOut("c", cP(`int *p = 0L; printf("%d", !p);`), "1");
});
test("R9-CC-3e: 0u（接尾辞で包まれた 0）・(0)・0x0 もヌルポインタ定数として受理", async () => {
  await expectOut("c", cP(`int *p = 0u; printf("%d", !p);`), "1");
  await expectOut("c", cP(`int *p = (0); printf("%d", !p);`), "1");
  await expectOut("c", cP(`int *p = 0x0; printf("%d", !p);`), "1");
});
test("R9-CC-3d: 変数に保持された 0 と非ゼロ定数のポインタ初期化は従来どおり停止", async () => {
  await expectErr("c", cP(`int z = 0; int *p = z; printf("x");`), /ポインタ型が一致しません/);
  await expectErr("c", cP(`int *p = 1; printf("x");`), /ポインタ型が一致しません/);
});

/* ---- 保持確認（第7試行・バッチ50是正分） ---- */
test("R9-H1: C ラベル文は「ラベル（top:）」の名前指し停止（バッチ50文言是正の保持）", async () => {
  await expectErr("c", cP(`int i = 0; top: i++; if (i < 1) printf("x");`), /ラベル（top:）/);
});
test("R9-H2: std::ranges::fold_left は名前指し停止の保持", async () => {
  const r = await run("cpp", `#include <algorithm>\n#include <vector>\nint main(){ std::vector<int> v = {1, 2, 3, 4}; int s = std::ranges::fold_left(v, 0, std::plus<int>()); return 0; }`);
  assert.ok(errors(r).some((e) => /std::ranges::fold_left は未対応/.test(e)), errors(r).join(" | "));
});
test("R9-H3: std::bind_back は検証環境未実装の名前指し停止の保持（NOEXIST）", async () => {
  const r = await run("cpp", `#include <iostream>\n#include <functional>\nint main(){ auto g = std::bind_back(std::minus<int>(), 3); std::cout << g(10); return 0; }`);
  assert.ok(errors(r).some((e) => /std::bind_back/.test(e) && /未対応/.test(e)), errors(r).join(" | "));
});
