// 拡張ブロック E5（C 高度差分の未対応 342 件）: 対応化 48 件の
// 意味論テスト。期待値は gcc 13.3.0（glibc、LC_ALL=C）実走で
// 裏付けた。実測とモデルが食い違う箇所は、残差として報告書に
// 記録してある（fscanf の「符号だけ＋EOF」等）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine } from "../js/types/c/advanced-engine.js";
applyAdvancedEngine(getDefinition("c"));
import { referenceAdvanced as refStdio } from "../js/types/c/ref-stdio-advanced.js";
import { referenceAdvanced as refStdlib } from "../js/types/c/ref-stdlib-advanced.js";
import { referenceAdvanced as refWide } from "../js/types/c/ref-wide-advanced.js";
import { referenceAdvanced as refUnsup } from "../js/types/c/ref-unsupported-advanced.js";

const run = async (code) => {
  const d = getDefinition("c");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const first = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], `${code} -> ${JSON.stringify(errors(r))}`);
  return r.paths[0];
};
const out1 = async (code) =>
  (await first(code)).outputs.map((o) => o.text).join("");
const expectError = async (code, pattern, category) => {
  const r = await run(code);
  const errs = errors(r);
  assert.ok(
    errs.some((e) => pattern.test(e) && (!category || e.startsWith(category + ":"))),
    `${code} -> ${JSON.stringify(errs)}`,
  );
};
const C = (body, inc = "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>") =>
  `${inc}\nint main() {\n${body}\n return 0;\n}`;

/* ---------- div 系: 符号の組と 0 除算 ---------- */
test("E5 div: 商は 0 方向へ切り捨て、剰余は被除数の符号（gcc 実測）", async () => {
  assert.equal(await out1(C(`div_t r = div(-10, 3); printf("%d %d", r.quot, r.rem);`)), "-3 -1");
  assert.equal(await out1(C(`div_t r = div(10, -3); printf("%d %d", r.quot, r.rem);`)), "-3 1");
  assert.equal(await out1(C(`printf("%d", div(10, 3).quot + div(10, 3).rem);`)), "4");
  assert.equal(await out1(C(`ldiv_t r = ldiv(-3000000000L, 7L); printf("%d %d", (int)r.quot, (int)r.rem);`, "#include <stdio.h>\n#include <stdlib.h>")), "-428571428 -4");
  assert.equal(await out1(C(`imaxdiv_t r = imaxdiv(-100, 7); printf("%d %d", (int)r.quot, (int)r.rem);`, "#include <stdio.h>\n#include <stdlib.h>\n#include <inttypes.h>")), "-14 -2");
  // 構造体のコピー・受け渡し。
  assert.equal(await out1(C(`div_t a = div(7, 2); div_t b = a; printf("%d %d", b.quot, b.rem);`)), "3 1");
});
test("E5 div: 0 除算は未定義動作で停止する", async () => {
  await expectError(C(`div_t r = div(1, 0); printf("%d", r.quot);`), /0 で割る/, "未定義動作");
  await expectError(C(`div_t r = div(-2147483647 - 1, -1); printf("%d", r.quot);`), /表せません|未定義動作/, "未定義動作");
});
test("E5 lldiv: 安全整数を超える結果は未確認で停止する", async () => {
  // -9e18/3 = -3e18 は JS 安全整数外。モデルは丸めずに正直に止まる。
  await expectError(C(`lldiv_t r = lldiv(-9000000000000000000LL, 3LL); printf("%d", (int)r.quot);`), /安全に計算できる範囲外/, "未確認");
});

/* ---------- setlocale: "C" 固定ロケールの行列 ---------- */
test("E5 setlocale: 照会・受理・拒否の行列（gcc 実測）", async () => {
  const inc = "#include <stdio.h>\n#include <locale.h>";
  assert.equal(await out1(C(`char *p = setlocale(6, NULL); printf("%s", p);`, inc)), "C");
  assert.equal(await out1(C(`printf("%s", setlocale(6, "POSIX"));`, inc)), "C");
  assert.equal(await out1(C(`printf("%s", setlocale(0, ""));`, inc)), "C");
  assert.equal(await out1(C(`printf("%d", setlocale(6, "xx_YY") == NULL);`, inc)), "1");
  assert.equal(await out1(C(`printf("%d", setlocale(99, "C") == NULL);`, inc)), "1");
  assert.equal(await out1(C(`printf("%d", setlocale(-1, "C") == NULL);`, inc)), "1");
});

/* ---------- wctype 系と mbsinit ---------- */
test("E5 wctype: 分類・変換の行列（gcc 実測）", async () => {
  const inc = "#include <stdio.h>\n#include <wctype.h>";
  assert.equal(await out1(C(`printf("%d %d %d", iswctype(65, wctype("alpha")), iswctype(53, wctype("alpha")), iswctype(53, wctype("digit")));`, inc)), "1 0 1");
  assert.equal(await out1(C(`printf("%d %d", wctype("alpha") != 0, wctype("bogus") == 0);`, inc)), "1 1");
  assert.equal(await out1(C(`printf("%d", iswctype(65, 0));`, inc)), "0");
  assert.equal(await out1(C(`printf("%d %d %d", towctrans(97, wctrans("toupper")), towctrans(65, wctrans("tolower")), towctrans(65, 0));`, inc)), "65 97 65");
  assert.equal(await out1(C(`printf("%d %d", wctrans("toupper") != 0, wctrans("bogus") == 0);`, inc)), "1 1");
  // 記述子 0 と未発行の記述子。
  await expectError(C(`printf("%d", iswctype(65, 99));`, inc), /未確認/, "未確認");
});
test("E5 mbsinit: NULL は初期状態 1、非 NULL は宣言不可で停止", async () => {
  const inc = "#include <stdio.h>\n#include <wchar.h>";
  assert.equal(await out1(C(`printf("%d", mbsinit(NULL));`, inc)), "1");
  await expectError(C(`mbstate_t st; printf("%d", mbsinit(&st));`, inc), /未対応/, "未対応");
});

/* ---------- stdio: 往復と基本の指標 ---------- */
test("E5 stdio: ファイルへの書き込みと読み取りの往復", async () => {
  assert.equal(await out1(C(`FILE *f = fopen("a.txt", "w"); fputs("Hello\\nWorld\\n", f); fputc('X', f); fprintf(f, "%d", 42); fclose(f); f = fopen("a.txt", "r"); char buf[32]; char *g = fgets(buf, 32, f); printf("[%s]", buf); printf("%d %d", fgetc(f), (int)ftell(f)); fclose(f);`)), "[Hello\n]87 7");
  assert.equal(await out1(C(`FILE *f = fopen("nope.txt", "r"); printf("%d", f == NULL);`)), "1");
  // 戻り値の実測: fputs は 1、fputc(300) は 44、puts は改行込み。
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); printf("%d %d %d", puts("ab"), fputs("x", f), fputc(300, f)); fclose(f);`)), "ab\n3 1 44");
});
test("E5 stdio: 標準ストリームの同一性と影付き", async () => {
  assert.equal(await out1(C(`FILE *o = stdout; printf("%d ", o == stdout); fputs("V", o);`)), "1 V");
  assert.equal(await out1(C(`puts("via puts"); putchar('P'); printf("|"); fputs("F", stdout); fprintf(stderr, "E");`)), "via puts\nP|FE");
  // 同名のユーザ変数が標準ストリームより優先される。
  assert.equal(await out1(C(`int stdout = 7; printf("%d", stdout);`)), "7");
  // FILE 値の宣言は停止する。
  await expectError(C(`FILE f; printf("x");`), /FILE 型の変数はポインタ/, "未対応");
});
test("E5 stdio: stdin は常に空（getchar／scanf）", async () => {
  assert.equal(await out1(C(`int v = 0; printf("%d %d", getchar(), scanf("%d", &v));`)), "-1 -1");
  // ungetc で戻した文字だけが読める。
  assert.equal(await out1(C(`ungetc(120, stdin); printf("%d %d", getchar(), getchar());`)), "120 -1");
  assert.equal(await out1(C(`ungetc(53, stdin); ungetc(52, stdin); int v = 0; int r = scanf("%d", &v); printf("%d %d", r, v);`)), "1 45");
});
test("E5 stdio: 指標（feof／ferror／clearerr）と読み書きの癖", async () => {
  // gcc 実測: 書込専用への fgetc は EOF＋ferror=1、feof=0。
  assert.equal(await out1(C(`FILE *f = fopen("e.txt", "w"); int c = fgetc(f); printf("%d %d %d ", c, ferror(f), feof(f)); clearerr(f); printf("%d ", ferror(f)); fclose(f); f = fopen("e.txt", "r"); printf("%d %d", fgetc(f), feof(f)); fclose(f);`)), "-1 1 0 0 -1 1");
  // gcc 実測: fscanf だけは書込専用でも指標を立てずに EOF。
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); int v = 0; int r = fscanf(f, "%d", &v); printf("%d %d %d", r, ferror(f), feof(f)); fclose(f);`)), "-1 0 0");
  // 空ファイルへの fscanf は -1＋feof。
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); fclose(f); f = fopen("q.txt", "r"); int v = 0; printf("%d %d", fscanf(f, "%d", &v), feof(f)); fclose(f);`)), "-1 1");
});
test("E5 stdio: ungetc の癖（書込専用でも成功し、fseek で破棄）", async () => {
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); int u = ungetc(65, f); int c = fgetc(f); printf("%d %d %d", u, c, ferror(f)); fclose(f);`)), "65 65 0");
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); fputs("AB", f); fclose(f); f = fopen("q.txt", "r"); fgetc(f); fgetc(f); int e = fgetc(f); ungetc(90, f); fseek(f, 0, 0); printf("%d %d %d", e, feof(f), fgetc(f)); fclose(f);`)), "-1 0 65");
  assert.equal(await out1(C(`FILE *f = fopen("u.txt", "w"); fputs("AB", f); fclose(f); f = fopen("u.txt", "r"); int c = fgetc(f); ungetc(c, f); printf("%d %d", (int)ftell(f), fgetc(f)); fclose(f);`)), "0 65");
});
test("E5 stdio: fseek／ftell／rewind と追加モード", async () => {
  assert.equal(await out1(C(`FILE *f = fopen("s.txt", "w"); fputs("0123456789", f); fclose(f); f = fopen("s.txt", "r"); fseek(f, 3, 0); printf("%d %d ", fgetc(f), (int)ftell(f)); fseek(f, -2, 1); printf("%d ", fgetc(f)); fseek(f, 0, 2); printf("%d %d", (int)ftell(f), fgetc(f)); fclose(f);`)), "51 4 50 10 -1");
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); fputs("AB", f); fclose(f); f = fopen("q.txt", "r"); fgetc(f); printf("%d %d", fseek(f, -5, 0), (int)ftell(f)); fclose(f);`)), "-1 1");
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w+"); fputs("ABCD", f); fseek(f, 1, 0); fputc(88, f); rewind(f); char b[8]; char *g = fgets(b, 8, f); printf("%s", b); fclose(f);`)), "AXCD");
  // a+: 読みは先頭から、書き込みは末尾へ。
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); fputs("AB", f); fclose(f); f = fopen("q.txt", "a+"); printf("%d %d ", (int)ftell(f), fgetc(f)); fputc(67, f); fclose(f); f = fopen("q.txt", "r"); char b[8]; char *g = fgets(b, 8, f); printf("%s", b); fclose(f);`)), "0 65 ABC");
});
test("E5 stdio: fgets の境界（n=1／n=0）", async () => {
  assert.equal(await out1(C(`FILE *f = fopen("g.txt", "w"); fputs("AB", f); fclose(f); f = fopen("g.txt", "r"); char buf[8]; buf[0] = 88; char *g = fgets(buf, 1, f); printf("%d %d %d", g != NULL, buf[0], (int)ftell(f)); fclose(f);`)), "1 0 0");
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); fputs("AB", f); fclose(f); f = fopen("q.txt", "r"); char buf[4]; buf[0] = 88; char *g = fgets(buf, 0, f); printf("%d %d %d", g == NULL, buf[0], feof(f)); fclose(f);`)), "1 88 0");
});
test("E5 stdio: fread／fwrite（int 配列の LE 往復と部分要素）", async () => {
  assert.equal(await out1(C(`int vals[3] = {16909060, -1, 256}; FILE *f = fopen("b.dat", "wb"); int w = fwrite(vals, 4, 3, f); fclose(f); int back[3] = {0,0,0}; f = fopen("b.dat", "rb"); int r = fread(back, 4, 3, f); printf("%d %d %d %d %d", w, r, back[0], back[1], back[2]); fclose(f);`)), "3 3 16909060 -1 256");
  // gcc 実測: 6 バイトのファイルから 4 バイト要素を 2 個読むと、
  // 戻り値 1、位置 6、feof=1、2 個目の下位 2 バイトだけが書かれる。
  assert.equal(await out1(C(`FILE *f = fopen("q.bin", "wb"); unsigned char raw[6] = {1,2,3,4,5,6}; fwrite(raw, 1, 6, f); fclose(f); f = fopen("q.bin", "rb"); int eb[2] = {0, 0}; int n = fread(eb, 4, 2, f); printf("%d %d %d %d %d", n, (int)ftell(f), feof(f), eb[0], eb[1]); fclose(f);`)), "1 6 1 67305985 1541");
  // size または count が 0 なら何も起きない。
  assert.equal(await out1(C(`FILE *f = fopen("q.bin", "wb"); fclose(f); f = fopen("q.bin", "rb"); int eb[1] = {0}; printf("%d %d %d", (int)fread(eb, 0, 3, f), (int)fread(eb, 3, 0, f), feof(f)); fclose(f);`)), "0 0 0");
  // 読み取り専用への fwrite は 0＋ferror。
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); fputs("AB", f); fclose(f); f = fopen("q.txt", "r"); int vals[1] = {7}; printf("%d %d", (int)fwrite(vals, 4, 1, f), ferror(f)); fclose(f);`)), "0 1");
  // char 配列の NUL バイトもそのまま読む。
  assert.equal(await out1(C(`FILE *f = fopen("q.bin", "wb"); fputc(65, f); fputc(0, f); fputc(66, f); fclose(f); f = fopen("q.bin", "rb"); char b[4] = {0,0,0,0}; int n = fread(b, 1, 3, f); printf("%d %d %d %d", n, b[0], b[1], b[2]); fclose(f);`)), "3 65 0 66");
});
test("E5 stdio: remove／rename／tmpfile／perror／setvbuf／freopen", async () => {
  assert.equal(await out1(C(`FILE *f = fopen("r1.txt", "w"); fputs("x", f); fclose(f); printf("%d %d ", rename("r1.txt", "r2.txt"), remove("r2.txt")); printf("%d", remove("r2.txt"));`)), "0 0 -1");
  assert.equal(await out1(C(`FILE *f = tmpfile(); fputs("tmp", f); rewind(f); char buf[8]; char *g = fgets(buf, 8, f); printf("[%s]", buf); fclose(f);`)), "[tmp]");
  assert.equal(await out1(C(`FILE *f = fopen("zz.txt", "r"); perror("myopen");`)), "myopen: No such file or directory\n");
  assert.equal(await out1(C(`FILE *f = fopen("v.txt", "w"); printf("%d %d", setvbuf(f, NULL, 2, 0), setvbuf(f, NULL, 99, 0)); fclose(f);`)), "0 -1");
  assert.equal(await out1(C(`FILE *f = fopen("q.txt", "w"); fputs("AB", f); f = freopen(NULL, "r", f); printf("%d %d", f != NULL, fgetc(f)); fclose(f);`)), "1 65");
});

/* ---------- ワイド文字の入出力 ---------- */
test("E5 wide IO: ASCII の往復と、範囲外の '?' 置換（\"C\" ロケール）", async () => {
  assert.equal(await out1(C(`FILE *f = fopen("w.txt", "w"); fputwc(65, f); putwchar(66); fclose(f); f = fopen("w.txt", "r"); printf("%d %d", fgetwc(f), getwchar()); fclose(f);`)), "B65 -1");
  // 収束R1（C/C++ レーン）で glibc 実測により是正：fputwc(200) は "C"
  // ロケールでは失敗せず、'?' を書いて引数値 200 を返し、エラー指標も
  // 立たない（旧ピンの「-1 1」は実測と異なる前提だった）。
  assert.equal(await out1(C(`FILE *f = fopen("w.txt", "w"); int r = fputwc(200, f); printf("%d %d", r, ferror(f)); fclose(f);`)), "200 0");
  assert.equal(await out1(C(`FILE *f = fopen("w.txt", "w"); fputc(65, f); fclose(f); f = fopen("w.txt", "r"); int c = fgetwc(f); ungetwc(c, f); printf("%d", fgetwc(f)); fclose(f);`)), "65");
  assert.equal(await out1(C(`printf("%d", getwchar());`)), "-1");
});

/* ---------- 残置の未対応は正直に止まる ---------- */
test("E5 residual: 残置した未対応は引き続き停止する", async () => {
  await expectError(C(`FILE *f = fopen("q.txt", "r"); fpos_t p; int r = fgetpos(f, &p); printf("%d", r);`), /未対応/, "未対応");
  await expectError(C(`char *e = getenv("PATH"); printf("%d", e == NULL);`), /対応していません/);
  await expectError(C(`int x = 0; qsort(NULL, 0, 4, NULL); printf("%d", x);`), /対応していません|未対応/);
});

/* ---------- リファレンス整合 ---------- */
test("E5 reference: 件数とステータス分布、移動した 43 件の所在", async () => {
  assert.equal(refStdio.length, 45); // X2 で Annex K の stdio 系 11 件が移動してきた
  assert.ok(refStdio.every((r) => r.status === "supported"));
  assert.equal(refStdlib.length, 30);
  assert.ok(refStdlib.every((r) => r.status === "supported"));
  assert.equal(refWide.length, 87); // X2 で 38 件が対応化し、Annex K ワイド系 14 件が移動してきた
  assert.equal(refWide.filter((r) => r.status === "supported").length, 86);
  assert.equal(refWide.filter((r) => r.status === "unsupported").length, 1);
  assert.equal(refUnsup.length, 150); // X2 で複素数 69 件と Annex K 36 件が移動した
  assert.ok(refUnsup.every((r) => r.status === "unsupported"));
  const moved = [
    "div", "ldiv", "lldiv", "imaxdiv", "setlocale",
    "fopen", "fclose", "fflush", "freopen", "setbuf", "setvbuf",
    "fprintf", "fscanf", "scanf", "fgetc", "fgets", "fputc", "fputs",
    "getc", "getchar", "putc", "putchar", "puts", "ungetc",
    "fread", "fwrite", "fseek", "ftell", "rewind", "clearerr",
    "feof", "ferror", "perror", "remove", "rename", "tmpfile",
    "fgetwc", "getwc", "getwchar", "fputwc", "putwc", "putwchar", "ungetwc",
  ];
  assert.equal(moved.length, 43);
  const unsupNames = new Set(refUnsup.map((r) => r.name));
  for (const n of moved) assert.ok(!unsupNames.has(n), `${n} が未対応側に残っている`);
  // 全 611 件（統合時の実測母数と一致。X2 ではファイル間の移動と
  // ref-complex の新設だけで、高度差分全体の母数は変わらない）。
  const total = refStdio.length + refStdlib.length + refWide.length + refUnsup.length
    + (await import("../js/types/c/ref-math-advanced.js")).referenceAdvanced.length
    + (await import("../js/types/c/ref-string-advanced.js")).referenceAdvanced.length
    + (await import("../js/types/c/ref-complex-advanced.js")).referenceAdvanced.length;
  assert.equal(total, 611);
});
test("E5 reference: 対応化した全項目の example が断片として実行できる", async () => {
  const supported = [
    ...refStdio.filter((r) => r.status === "supported"),
    ...refStdlib.filter((r) => r.status === "supported"),
    ...refWide.filter((r) => r.status === "supported"),
  ];
  for (const item of supported) {
    const r = await run(item.example);
    assert.deepEqual(errors(r), [], `${item.name}: ${JSON.stringify(errors(r))}`);
  }
});
