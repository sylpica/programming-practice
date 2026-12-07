// 収束判定ラウンド第7試行（CFAM-CCレーン：C／C++ 専任）の回帰テスト。
// 期待値はすべて実コンパイラ（gcc／g++ 13.3.0、-std=c17／-std=c++23）
// の実走で採取した一次情報に基づく。
// R8-CC-1: 単項 ~（ビット反転）が C／C++ の全位置で欠落していた。
//   字句（script.js の演算子正規表現に ~ が無い）・構文（atom の接頭
//   受理リストに ~ が無い）・評価（c-family.js の読み取りフックに ~
//   の分岐が無い）の3点がそろって漏れており、~5 や f & ~0x0F の
//   ような基本イディオムが「この構文は説明に対応していません：~」
//   で停止していた。semantics・項目・台帳のどこにも未対応の開示は
//   無く、typeOf・定数畳み込み・sizeof 導出・複素数の CompileError
//   判定には ~ の扱いが既に存在した（受理と評価だけの欠落）。
//   是正：字句へ ~ を追加（c／cpp 以外の方言は従来どおり字句段階で
//   停止するゲート付き）、atom の c/cpp 接頭リストへ ~ を追加、
//   読み取りフックに整数昇格後の BigInt 反転分岐を新設（浮動小数点
//   型は CompileError、複素数の CompileError は従来どおり）。
// R8-CC-2: 単項 +／- の整数昇格の欠落（~ の検証中に発見）。
//   根A（評価）：符号なし単項 +／- が被演算子自身の幅で折り返して
//     いたため -(unsigned char 65) が 191 になっていた（実物は
//     int へ昇格して -65）。unsigned char／unsigned short を int へ
//     昇格してから計算するよう是正。
//   根B（型・表示）：typeOf が単項演算子の結果型を被演算子の型の
//     まま返していたため、cout << +c が 'A'、cout << -c が '¿' の
//     ように文字として描画されていた。typeOf の単項ケースで小さい
//     型への +／-／~ の結果型を int と返すよう是正（R7-160 の
//     sizeof 導出の特例と同じ昇格規則を一般化）。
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
const cppP = (body) => `#include <iostream>\nint main(){ ${body} return 0; }`;

/* ---------------- R8-CC-1a: C の ~ の値（実 gcc 13.3 実測） ---------------- */

test("R8-CC-1a: C の単項 ~ は整数昇格後に反転する", async () => {
  await expectOut("c", cP(`printf("%d", ~5);`), "-6");
  await expectOut("c", cP(`printf("%d", ~0);`), "-1");
  await expectOut("c", cP(`printf("%d", ~~7);`), "7");
  await expectOut("c", cP(`printf("%u", ~0u);`), "4294967295");
  await expectOut("c", cP(`printf("%d", ~(unsigned char)0xFF);`), "-256");
  await expectOut("c", cP(`int f = 0x3C; printf("%d", f & ~0x0F);`), "48");
  await expectOut("c", cP(`long v = 5L; printf("%ld", ~v);`), "-6");
});

test("R8-CC-1a: C の ~ は全ての構文位置で使える", async () => {
  await expectOut("c", cP(`int x = 5; if (~x == -6) printf("Y"); else printf("N");`), "Y");
  await expectOut("c", cP(`int x = 0; printf("%d", ~x ? 10 : 20);`), "10");
  await expectOut("c", cP(`int a[4] = {10, 20, 30, 40}; int i = 1; printf("%d", a[~i & 3]);`), "30");
  await expectOut("c", cP(`int s = 0; for (int i = 0; i < 4; i++) s += ~i; printf("%d", s);`), "-10");
  await expectOut("c", cP(`int x = 7; x = ~x; x = ~x; printf("%d", x);`), "7");
  await expectOut("c", cP(`printf("%zu", sizeof(~(unsigned char)1));`), "4");
  await expectOut("c", cP(`printf("%zu", sizeof(~1L));`), "8");
});

/* ---------------- R8-CC-1b: C++ の ~ の値（実 g++ 13.3 実測） ---------------- */

test("R8-CC-1b: C++ の単項 ~ は整数昇格後に反転する", async () => {
  await expectOut("cpp", cppP(`std::cout << ~5 << " " << ~0u;`), "-6 4294967295");
  await expectOut("cpp", cppP(`unsigned char c = 0; std::cout << ~c;`), "-1");
  await expectOut("cpp", cppP(`bool b = true; std::cout << ~b;`), "-2");
});

/* ---------------- R8-CC-1c: ~ の型エラー（実物はコンパイルエラー） ---------------- */

test("R8-CC-1c: 浮動小数点型への ~ は CompileError で停止する", async () => {
  await expectErr("c", cP(`double d = 1.5; printf("%d", ~d);`), /浮動小数点型に ~（ビット反転）は使えません/);
  await expectErr("cpp", cppP(`float f = 1.5f; std::cout << ~f;`), /浮動小数点型に ~（ビット反転）は使えません/);
});

/* ---------------- R8-CC-2a: 単項 +／- の昇格（値） ---------------- */

test("R8-CC-2a: 符号なし小さい型の単項 - は int へ昇格してから否定する", async () => {
  await expectOut("c", cP(`unsigned char c = 65; printf("%d %d", -c, +c);`), "-65 65");
  await expectOut("c", cP(`unsigned char c = 65; int x = -c; printf("%d %d", x, -c + 1);`), "-65 -64");
  await expectOut("c", cP(`unsigned short s = 100; printf("%d", -s);`), "-100");
  // 対照：unsigned int 自体の否定は従来どおり uint 幅で折り返す。
  await expectOut("c", cP(`unsigned int u = 5; printf("%u", -u);`), "4294967291");
});

/* ---------------- R8-CC-2b: 単項 +／-／~ の結果型（cout 表示） ---------------- */

test("R8-CC-2b: cout は昇格後の単項演算結果を整数として表示する", async () => {
  await expectOut("cpp", cppP(`unsigned char c = 65; std::cout << +c;`), "65");
  await expectOut("cpp", cppP(`unsigned char c = 65; std::cout << -c;`), "-65");
  await expectOut("cpp", cppP(`unsigned char c = 65; std::cout << ~c;`), "-66");
  await expectOut("cpp", cppP(`char c = 65; std::cout << +c << " " << -c << " " << ~c;`), "65 -65 -66");
  await expectOut("cpp", cppP(`bool b = true; std::cout << ~b << " " << -b;`), "-2 -1");
});
