// 拡張フェーズ2・ブロックX2（C 残置: 複素数／Annex K／ワイド文字列）:
// 対応化 143 件（複素数 69、ワイド 38、Annex K 36）と E5 既知残置
// 5 件の再実測結果の意味論テスト。
// 期待値の根拠: 複素数・ワイド・残置は gcc 13.3.0（glibc、
// LC_ALL=C）の実走グリッド照合。Annex K は glibc に実装が無い
// ため、C11 ドラフト N1570 の条文（一次資料）に照合した
// （ハンドラ不発の規約と戻り値の MSVC 対応はリファレンスに開示）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine } from "../js/types/c/advanced-engine.js";
import { referenceAdvanced as refComplex } from "../js/types/c/ref-complex-advanced.js";
import { referenceAdvanced as refString } from "../js/types/c/ref-string-advanced.js";
applyAdvancedEngine(getDefinition("c"));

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
const C = (body, inc = "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <wchar.h>\n#include <complex.h>\n#include <math.h>") =>
  `${inc}\nint main() {\n${body}\n return 0;\n}`;

/* ================= 複素数 ================= */

test("X2 complex: 宣言・sizeof・I・四則（gcc 実測グリッド）", async () => {
  assert.equal(await out1(C(`printf("%zu %zu %zu %zu", sizeof(float complex), sizeof(double complex), sizeof(long double complex), sizeof(wchar_t));`)), "8 16 32 4");
  assert.equal(await out1(C(`double complex z = CMPLX(3.0, 4.0); printf("%f %f", creal(z), cimag(z));`)), "3.000000 4.000000");
  assert.equal(await out1(C(`double complex z = 2.0 * I; printf("%f %f", creal(z), cimag(z));`)), "0.000000 2.000000");
  assert.equal(await out1(C(`double complex a = CMPLX(1.0, 2.0); double complex b = CMPLX(3.0, 4.0); double complex m = a * b; printf("%f %f", creal(m), cimag(m));`)), "-5.000000 10.000000");
  // スケーリング除算: 素朴な計算では分子が溢れる入力でも (0, 1) に一致する。
  assert.equal(await out1(C(`double complex a = CMPLX(1e308, 1e308); double complex b = CMPLX(1e308, -1e308); double complex q = a / b; printf("%d", (int)(q == CMPLX(0.0, 1.0)));`)), "1");
  // 符号付きゼロの等価性: (0, -0) == (0, 0) は真。
  assert.equal(await out1(C(`double complex a = CMPLX(0.0, -0.0); printf("%d", (int)(a == CMPLX(0.0, 0.0)));`)), "1");
  // 実数へのキャストは実部を取り出す（暗黙変換も同じ、gcc 実測）。
  assert.equal(await out1(C(`double complex z = CMPLX(3.0, 4.0); double d = z; printf("%f %d", d, (int)z);`)), "3.000000 3");
});

test("X2 complex: 関数群の代表値（グリッド照合済み）", async () => {
  assert.equal(await out1(C(`double complex r = csqrt(CMPLX(3.0, 4.0)); printf("%f %f", creal(r), cimag(r));`)), "2.000000 1.000000");
  assert.equal(await out1(C(`printf("%f %d", cabs(CMPLX(3.0, 4.0)), (int)(carg(CMPLX(0.0, 1.0)) * 1000));`)), "5.000000 1570");
  // clog の分枝: -1+0i の虚部は +π。
  assert.equal(await out1(C(`double complex r = clog(CMPLX(-1.0, 0.0)); printf("%d", (int)(cimag(r) * 1000));`)), "3141");
  // cpow((-1,0), 0.5) = 0+1i（実部は 0 に丸まる）。
  assert.equal(await out1(C(`double complex r = cpow(CMPLX(-1.0, 0.0), CMPLX(0.5, 0.0)); printf("%f %f", creal(r), cimag(r));`)), "0.000000 1.000000");
  // casin(2+0i) = π/2 + i・acosh(2)。
  assert.equal(await out1(C(`double complex r = casin(CMPLX(2.0, 0.0)); printf("%f %f", creal(r), cimag(r));`)), "1.570796 1.316958");
  assert.equal(await out1(C(`double complex r = conj(CMPLX(1.0, 2.0)); printf("%f %f", creal(r), cimag(r));`)), "1.000000 -2.000000");
  // cpow の 0 底規則（実測: glibc ランタイム。定数畳み込みの MPC とは異なる）。
  assert.equal(await out1(C(`double complex r = cpow(CMPLX(0.0, 0.0), CMPLX(0.0, 0.0)); printf("%d", (int)isnan(creal(r)));`)), "1");
  assert.equal(await out1(C(`double complex w = CMPLX(2.0, 0.0); double complex r = cpow(CMPLX(0.0, 0.0), w); printf("%f", creal(r));`)), "0.000000");
});

test("X2 complex: float 版は float へ丸め、long double 版は double 精度（開示）", async () => {
  assert.equal(await out1(C(`float complex z = csqrtf(CMPLXF(2.0f, 0.0f)); printf("%d", (int)(z == CMPLXF(1.4142135f, 0.0f)));`)), "1");
  assert.equal(await out1(C(`long double complex z = csqrtl(CMPLXL(3.0, 4.0)); printf("%Lf %Lf", creall(z), cimagl(z));`)), "2.000000 1.000000");
});

/* ================= ワイド文字列・メモリ ================= */

test("X2 wide: 基本操作（gcc 実測）", async () => {
  assert.equal(await out1(C(`wchar_t buf[16]; wcscpy(buf, L"hello"); printf("%zu %d %d", wcslen(buf), wcscmp(buf, L"hello"), wcscmp(buf, L"hellp"));`)), "5 0 -1");
  // 比較は符号のみ返す（glibc の大きさは揺れるため開示済み）。
  assert.equal(await out1(C(`printf("%d %d %d", wcscmp(L"ab", L"abc"), wcscmp(L"abc", L"ab"), wcsncmp(L"abc", L"abd", 2));`)), "-1 1 0");
  assert.equal(await out1(C(`wchar_t buf[6]; int i; for (i = 0; i < 6; i++) buf[i] = 99; wcsncpy(buf, L"ab", 5); printf("%d %d %d %d %d %d", (int)buf[0], (int)buf[1], (int)buf[2], (int)buf[3], (int)buf[4], (int)buf[5]);`)), "97 98 0 0 0 99");
  assert.equal(await out1(C(`wchar_t buf[16] = L"ab"; wcscat(buf, L"cdef"); wcsncat(buf, L"ghij", 2); printf("%ls %zu", buf, wcslen(buf));`)), "abcdefgh 8");
  assert.equal(await out1(C(`wchar_t *p = wcsstr(L"abcd", L"cd"); printf("%d", (int)*p);`)), "99");
  assert.equal(await out1(C(`printf("%zu %zu", wcsspn(L"aabc", L"ab"), wcscspn(L"abc", L"c"));`)), "3 2");
});

test("X2 wide: wcstok／wmem 系／xfrm・coll（gcc 実測）", async () => {
  assert.equal(await out1(C(`wchar_t buf[] = L"a,,b,c"; wchar_t *save = NULL; wchar_t *t1 = wcstok(buf, L",", &save); wchar_t *t2 = wcstok(0, L",", &save); wchar_t *t3 = wcstok(0, L",", &save); wchar_t *t4 = wcstok(0, L",", &save); printf("%ls %ls %ls %d", t1, t2, t3, (int)(t4 == 0));`)), "a b c 1");
  assert.equal(await out1(C(`wchar_t a[4] = { 65, 66, 0, 0 }; wchar_t b[4]; wmemcpy(b, a, 3); wmemset(b, 88, 2); printf("%d %d %d", wmemcmp(a, b, 3) < 0, (int)b[0], (int)b[1]);`)), "1 88 88");
  assert.equal(await out1(C(`wchar_t x[8]; printf("%zu %d %zu", wcsxfrm(x, L"abc", 8), wcscoll(L"ab", L"ab"), wcsxfrm(0, L"abc", 0));`)), "3 0 3");
});

test("X2 wide: 数値変換（gcc 実測）", async () => {
  assert.equal(await out1(C(`wchar_t *end = NULL; long v = wcstol(L" -42abc", &end, 10); printf("%ld %d", v, (int)*end);`)), "-42 97");
  assert.equal(await out1(C(`printf("%lu %f %d", wcstoul(L"42", 0, 10), wcstod(L"0x1.8p1", 0), (int)wcstod(L"abc", 0));`)), "42 3.000000 0");
  // 安全整数を超える結果は狭 strtol と同じ方針で「未確認」停止。
  await expectError(C(`printf("%lu", wcstoul(L"-1", 0, 10));`), /安全に計算できる範囲外/, "未確認");
});

test("X2 wide: マルチバイト変換（gcc 実測）", async () => {
  assert.equal(await out1(C(`wchar_t wc = 0; int n1 = mbtowc(&wc, "A", 1); int got = (int)wc; int n2 = mbtowc(&wc, "A", 0); printf("%d %d %d", n1, got, n2);`)), "1 65 -1");
  assert.equal(await out1(C(`wchar_t wc = 0; printf("%d %d", (int)mbrtowc(&wc, "A", 0, NULL), (int)mbrtowc(&wc, "A", 1, NULL));`)), "-2 1");
  assert.equal(await out1(C(`unsigned char bad[2]; bad[0] = 130; bad[1] = 0; wchar_t wc = 0; printf("%d", mbtowc(&wc, bad, 1));`)), "-1");
  assert.equal(await out1(C(`wchar_t buf[8]; int c1 = (int)mbstowcs(buf, "AB", 8); char out[8]; int c2 = (int)wcstombs(out, buf, 8); printf("%d %d %c%c", c1, c2, out[0], out[1]);`)), "2 2 AB");
  // mbsrtowcs の EILSEQ: -1 を返し、変換元は不正バイトの位置に残る。
  assert.equal(await out1(C(`char bad[4]; sprintf(bad, "%c%c%c", 65, 128, 67); char *q = bad; wchar_t buf[8]; int r = (int)mbsrtowcs(buf, &q, 8, NULL); printf("%d %d", r, (int)*q);`)), "-1 128");
  assert.equal(await out1(C(`printf("%d %d", (int)mbrtoc16(0, "A", 1, NULL), (int)mbrtoc32(0, "A", 0, NULL));`)), "1 -2");
});

/* ================= Annex K: 文字列系 ================= */

test("X2 Annex K string: 正常系と違反時の宛先効果（N1570 照合）", async () => {
  assert.equal(await out1(C(`char d[8]; int r1 = strcpy_s(d, 8, "abc"); int r2 = strcat_s(d, 8, "de"); printf("%d %s %d", r1, d, r2);`)), "0 abcde 0");
  assert.equal(await out1(C(`char d[8]; strcpy_s(d, 8, "abc"); int r = strcpy_s(d, 3, "abcd"); printf("%d %d", r, (int)d[0]);`)), "34 0");
  assert.equal(await out1(C(`char d[8]; int r = strcpy_s(d, 8, 0); printf("%d %d", r, (int)d[0]);`)), "22 0");
  // N1570 の strncpy_s 例示そのまま: (6,"hello",100)→0、(5,非終端,7)→違反で d[0]=0、(5,src,4)→0 "good"。
  assert.equal(await out1(C(`char d1[6]; int r1 = strncpy_s(d1, 6, "hello", 100); char src2[7] = { 'g', 'o', 'o', 'd', 'n', 'e', 's' }; char d2[5]; int r2 = strncpy_s(d2, 5, src2, 7); char d3[5]; int r3 = strncpy_s(d3, 5, src2, 4); printf("%d %s %d %d %d %s", r1, d1, r2, (int)d2[0], r3, d3);`)), "0 hello 34 0 0 good");
  assert.equal(await out1(C(`char src[6] = { 'a', 'b', 'c', 'd', 'e', 'f' }; char d[4] = { 9, 9, 9, 9 }; int r = memcpy_s(d, 4, src, 5); printf("%d %d %d", r, (int)d[0], (int)d[3]);`)), "34 0 0");
  assert.equal(await out1(C(`char src[3] = { 'a', 'b', 0 }; char d[4]; int r = memcpy_s(d, 4, src, 2); printf("%d %c%c", r, d[0], d[1]);`)), "0 ab");
  // memset_s は違反時も先頭 smax バイトへ c を書く。
  assert.equal(await out1(C(`char m[4]; int r3 = memset_s(m, 4, 'x', 3); int r4 = memset_s(m, 2, 'y', 3); printf("%d %c%c%c %d", r3, m[0], m[1], m[2], r4);`)), "0 yyx 34");
});

test("X2 Annex K string: strtok_s の窓と strerror_s（N1570 照合）", async () => {
  assert.equal(await out1(C(`char buf[] = "a,b,c"; rsize_t mx = 6; char *ctx = NULL; char *t1 = strtok_s(buf, &mx, ",", &ctx); int m1 = (int)mx; char *t2 = strtok_s(0, &mx, ",", &ctx); printf("%s %d %s %d", t1, m1, t2, (int)mx);`)), "a 4 b 2");
  assert.equal(await out1(C(`char buf[64]; int r = strerror_s(buf, 64, 2); printf("%d %s %zu", r, buf, strerrorlen_s(2));`)), "0 No such file or directory 25");
  // 切り捨て時は末尾が "..." になる（N1570 の定め）。
  assert.equal(await out1(C(`char small[8]; int r = strerror_s(small, 8, 2); printf("%d %s", r, small);`)), "34 No s...");
  assert.equal(await out1(C(`printf("%zu %zu", strnlen_s(0, 5), strnlen_s("abc", 2));`)), "0 2");
});

/* ================= Annex K: stdio 系 ================= */

test("X2 Annex K stdio: fopen_s／tmpfile_s／freopen_s（N1570 照合）", async () => {
  assert.equal(await out1(C(`FILE *f = NULL; int r1 = fopen_s(&f, "a.txt", "w"); int ok = (int)(f != 0); fputs("hi", f); fclose(f); FILE *g = NULL; int r2 = fopen_s(&g, "missing.txt", "r"); printf("%d %d %d %d", r1, ok, r2, (int)(g == 0));`)), "0 1 2 1");
  assert.equal(await out1(C(`FILE *f = NULL; int r3 = fopen_s(&f, 0, "r"); printf("%d", r3);`)), "22");
  assert.equal(await out1(C(`FILE *f = NULL; int r = tmpfile_s(&f); fputs("xy", f); rewind(f); printf("%d %c", r, fgetc(f)); fclose(f);`)), "0 x");
  assert.equal(await out1(C(`FILE *f = fopen("a.txt", "w"); FILE *g = NULL; int r = freopen_s(&g, "b.txt", "w", f); printf("%d %d", r, (int)(g == f)); fclose(g);`)), "0 1");
});

test("X2 Annex K stdio: printf 系の違反（%n／NULL %s）と sprintf_s（N1570 照合）", async () => {
  assert.equal(await out1(C(`int r1 = printf_s("ok %d\\n", 42); int r2 = printf_s("bad %n\\n", 0); printf("r1=%d r2=%d\\n", r1, r2);`)), "ok 42\nr1=6 r2=-1\n");
  assert.equal(await out1(C(`char *np = NULL; int r3 = printf_s("null %s\\n", np); printf("r3=%d\\n", r3);`)), "r3=-1\n");
  assert.equal(await out1(C(`char buf[8]; int r1 = sprintf_s(buf, 8, "%d", 12345); int keep = (int)buf[0]; int r2 = sprintf_s(buf, 4, "%d", 12345); printf("%d %d %d", r1, r2, (int)buf[0]);`)), "5 0 0");
  // snprintf_s の切り捨ては違反ではなく必要長を返す。
  assert.equal(await out1(C(`char b2[8]; int r3 = snprintf_s(b2, 4, "%d", 12345); int r4 = snprintf_s(b2, 4, "%n", 0); printf("%d %s %d %d", r3, "123", r4, (int)b2[0]);`)), "5 123 -1 0");
});

test("X2 Annex K stdio: scanf 系のサイズ規則（N1570 Example 2 の意味論）", async () => {
  // バッファ 5 に "hello"（5 文字＋終端）は収まらない＝照合失敗で代入なし。
  assert.equal(await out1(C(`char s[5]; int n1 = sscanf_s("hello", "%s", s, 5); printf("%d", n1);`)), "0");
  assert.equal(await out1(C(`char t[6]; int n2 = sscanf_s("hello", "%s", t, 6); printf("%d %s", n2, t);`)), "1 hello");
  assert.equal(await out1(C(`char c = 0; int n4 = sscanf_s("ab", "%c", &c, 1); int n5 = sscanf_s("ab", "%c", &c, 0); printf("%d %c %d", n4, c, n5);`)), "1 a 0");
  assert.equal(await out1(C(`int x = 7; int n = scanf_s("%d", &x); printf("%d %d", n, x);`)), "-1 7");
  assert.equal(await out1(C(`char buf[8]; char *g = gets_s(buf, 8); printf("%d %d", (int)(g == 0), (int)buf[0]);`)), "1 0");
});

/* ================= Annex K: ワイド系 ================= */

test("X2 Annex K wide: 文字列系と変換系（N1570 照合）", async () => {
  assert.equal(await out1(C(`wchar_t d[8]; int r1 = wcscpy_s(d, 8, L"abc"); int r2 = wcscpy_s(d, 3, L"abcd"); printf("%d %d %d", r1, r2, (int)d[0]);`)), "0 34 0");
  assert.equal(await out1(C(`wchar_t d1[6]; int r1 = wcsncpy_s(d1, 6, L"hello", 100); wchar_t d[4] = { 9, 9, 9, 9 }; int r = wmemcpy_s(d, 4, L"abcdef", 5); printf("%d %ls %d %d", r1, d1, r, (int)d[0]);`)), "0 hello 34 0");
  assert.equal(await out1(C(`wchar_t buf[] = L"a,b,c"; rsize_t mx = 6; wchar_t *ctx = NULL; wchar_t *t1 = wcstok_s(buf, &mx, L",", &ctx); printf("%ls %d", t1, (int)mx);`)), "a 4");
  assert.equal(await out1(C(`int st = -9; char mb[4]; int r1 = wctomb_s(&st, mb, 4, L'A'); int s1 = st; int r2 = wctomb_s(&st, mb, 4, 0x3042); printf("%d %d %c %d %d", r1, s1, mb[0], r2, st);`)), "0 1 A 84 -1");
  assert.equal(await out1(C(`rsize_t rv = 99; wchar_t d[8]; int r1 = mbstowcs_s(&rv, d, 8, "AB", 10); int v1 = (int)rv; int c0 = (int)d[0]; int c1 = (int)d[1]; wchar_t e[8]; int r2 = mbstowcs_s(&rv, e, 3, "ABCD", 10); printf("%d %d %d %d %d %d %d", r1, v1, c0, c1, r2, (int)rv, (int)e[0]);`)), "0 2 65 66 34 -1 0");
  assert.equal(await out1(C(`rsize_t rv = 0; char mb[4]; int r = wcrtomb_s(&rv, mb, 4, L'B', NULL); printf("%d %d %c", r, (int)rv, mb[0]);`)), "0 1 B");
});

/* ================= E5 既知残置 5 件の再実測 ================= */

test("X2 residual: fscanf/sscanf の符号＋EOF は glibc と一致する（E5 の前提は測定誤り）", async () => {
  // glibc 実測: 符号だけの入力は照合失敗で 0（EOF ではない）。
  assert.equal(await out1(C(`int x = 7; printf("%d", sscanf("+", "%d", &x));`)), "0");
  assert.equal(await out1(C(`int x = 7; printf("%d", sscanf("-", "%d", &x));`)), "0");
  assert.equal(await out1(C(`int x = 7; printf("%d", sscanf("+x", "%d", &x));`)), "0");
  assert.equal(await out1(C(`int x = 7; printf("%d", sscanf("", "%d", &x));`)), "-1");
  assert.equal(await out1(C(`int x = 7; printf("%d %d", sscanf("+5", "%d", &x), x);`)), "1 5");
  // fscanf: "+" のファイルは 0 を返して EOF 指標が立つ（glibc 実測）。
  assert.equal(await out1(C(`FILE *f = fopen("t.txt", "w"); fputs("+", f); fclose(f); f = fopen("t.txt", "r"); int x = 7; int n = fscanf(f, "%d", &x); printf("%d %d", n, feof(f)); fclose(f);`)), "0 1");
  assert.equal(await out1(C(`FILE *f = fopen("t.txt", "w"); fputs("+x", f); fclose(f); f = fopen("t.txt", "r"); int x = 7; int n = fscanf(f, "%d", &x); printf("%d %d", n, feof(f)); fclose(f);`)), "0 0");
  assert.equal(await out1(C(`FILE *f = fopen("t.txt", "w"); fclose(f); f = fopen("t.txt", "r"); int x = 7; int n = fscanf(f, "%d", &x); printf("%d %d", n, feof(f)); fclose(f);`)), "-1 1");
});

test("X2 residual: printf の長さ修飾子と %ls を対応化（gcc 実測）", async () => {
  assert.equal(await out1(C(`long v = 42; unsigned long u = 42; printf("%ld %lld %lu", v, v, u);`)), "42 42 42");
  assert.equal(await out1(C(`rsize_t n = 7; printf("%zu %jd %td", n, 8L, 9L);`)), "7 8 9");
  assert.equal(await out1(C(`printf("%hd %hhd %hu", 70000, 300, -1);`)), "4464 44 65535");
  assert.equal(await out1(C(`printf("%lf %lc", 1.5, 65);`)), "1.500000 A");
  assert.equal(await out1(C(`wchar_t w[3] = { 97, 98, 0 }; printf("%ls", w);`)), "ab");
  // 型規律は従来どおり厳密（%u に int リテラルは不一致で停止）。
  await expectError(C(`printf("%u", 5);`), /書式と引数型が一致しません/);
  await expectError(C(`int x = 1; printf("%ld", x);`), /書式と引数型が一致しません/);
});

test("X2 residual: fclose(stdout) 後の printf は -1 を返し出力しない（gcc 実測）", async () => {
  const p = await first(C(`fclose(stdout); int r = printf("x");`, "#include <stdio.h>"));
  assert.equal(p.outputs.map((o) => o.text).join(""), "");
  assert.equal(p.vars.r, -1);
});

test("X2 residual: fopen \"rw\" はモデル規則として EINVAL のまま（開示済み）", async () => {
  assert.equal(await out1(C(`FILE *f = fopen("t.txt", "rw"); printf("%d", (int)(f == 0));`)), "1");
  assert.equal(await out1(C(`FILE *f = fopen("t.txt", "r+"); printf("%d", (int)(f == 0));`)), "1");
});

test("X2 residual: lldiv の安全整数方針は維持（範囲内は動作）", async () => {
  assert.equal(await out1(C(`lldiv_t r = lldiv(-100LL, 7LL); printf("%ld %ld", (long)r.quot, (long)r.rem);`)), "-14 -2");
});

test("X2 examples: ref-complex / ref-string の supported example は断片として実行できる", async () => {
  for (const arr of [refComplex, refString]) {
    for (const item of arr.filter((r) => r.status === "supported")) {
      const r = await run(item.example);
      assert.deepEqual(errors(r), [], `${item.name}: ${JSON.stringify(errors(r))}`);
    }
  }
});
