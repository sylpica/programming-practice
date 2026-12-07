// 収束判定ラウンド1（C／C++ レーン）の回帰テスト。
// 期待値はすべて gcc／g++ 13.3.0（glibc、LC_ALL=C）の実走で裏付けた
// （照合の詳細は docs/audit/CONV-R1-C-CPP.md）。
// 対象: 追記モードの初期 ftell／fscanf の EOF 指標／EOF 指標の粘着／
// 空文字列 fputs／ワイド入出力の非 ASCII 意味論／特殊関数の無限大・
// 定義域境界（erf・erfc・tgamma(-0)・assoc_legendre・zeta・expint・
// 楕円積分とベッセル関数の domain_error 停止）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { applyAdvancedEngine } from "../js/types/c/advanced-engine.js";
applyAdvancedEngine(getDefinition("c"));

const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));

/* ---------------- C: stdio ---------------- */
const runC = async (code) => {
  const d = getDefinition("c");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const C = (body) =>
  `#include <stdio.h>\n#include <string.h>\n#include <wchar.h>\nint main() {\n${body}\n return 0;\n}`;
const outC = async (body) => {
  const r = await runC(C(body));
  assert.deepEqual(errors(r), [], `${body} -> ${JSON.stringify(errors(r))}`);
  return r.paths[0].outputs.map((o) => o.text).join("");
};

test("conv-r1 C: 追記専用モードの初期 ftell はファイル末尾（glibc 実測）", async () => {
  const body = `
    FILE *w = fopen("s.txt", "w"); fputs("ABCDEF", w); fclose(w);
    FILE *f; int p;
    f = fopen("s.txt", "a"); p = (int)ftell(f); printf("a=%d ", p); fclose(f);
    f = fopen("s.txt", "ab"); p = (int)ftell(f); printf("ab=%d ", p); fclose(f);
    f = fopen("s.txt", "a+"); p = (int)ftell(f); printf("a+=%d ", p); fclose(f);
    f = fopen("s.txt", "a+b"); p = (int)ftell(f); printf("a+b=%d ", p); fclose(f);
    f = fopen("s.txt", "r"); f = freopen("s.txt", "a", f); p = (int)ftell(f); printf("fre=%d ", p); fclose(f);
    f = fopen("s.txt", "r"); f = freopen(NULL, "a", f); p = (int)ftell(f); printf("freN=%d", p); fclose(f);
  `;
  assert.equal(await outC(body), "a=6 ab=6 a+=0 a+b=0 fre=6 freN=6");
});

test("conv-r1 C: fscanf は変換が入力末尾で終わると EOF 指標を立てる（glibc 実測）", async () => {
  const body = `
    char buf[32]; int v; double dv; FILE *g; int r, e;
    g = fopen("s.txt", "w"); fputs("42", g); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%d", &v); e = feof(g); printf("d42:%d,%d ", r, e); fclose(g);
    g = fopen("s.txt", "w"); fputs("ab", g); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%s", buf); e = feof(g); printf("sab:%d,%d ", r, e); fclose(g);
    g = fopen("s.txt", "w"); fputs("abc", g); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%3s", buf); e = feof(g); printf("s3w:%d,%d ", r, e); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%8s", buf); e = feof(g); printf("s8w:%d,%d ", r, e); fclose(g);
    g = fopen("s.txt", "w"); fputs("ab", g); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%3c", buf); e = feof(g); printf("c3w:%d,%d ", r, e); fclose(g);
    g = fopen("s.txt", "w"); fputs("a", g); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%c", buf); e = feof(g); printf("c1:%d,%d ", r, e); fclose(g);
    g = fopen("s.txt", "w"); fputs("42 ", g); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%d ", &v); e = feof(g); printf("dsp:%d,%d ", r, e); fclose(g);
    g = fopen("s.txt", "w"); fputs("42 x", g); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%d ", &v); e = feof(g); printf("dspx:%d,%d ", r, e); fclose(g);
    g = fopen("s.txt", "w"); fputs("4.5", g); fclose(g);
    g = fopen("s.txt", "r"); r = fscanf(g, "%f", &dv); e = feof(g); printf("f45:%d,%d", r, e); fclose(g);
  `;
  assert.equal(
    await outC(body),
    "d42:1,1 sab:1,1 s3w:1,0 s8w:1,1 c3w:1,1 c1:1,0 dsp:1,1 dspx:1,0 f45:1,1",
  );
});

test("conv-r1 C: EOF 指標は粘着する（ファイルが伸びても読み取りは EOF のまま）", async () => {
  const body = `
    FILE *h = fopen("s.txt", "w"); fputs("ab", h); fclose(h);
    h = fopen("s.txt", "r");
    int c1 = fgetc(h); int c2 = fgetc(h); int c3 = fgetc(h);
    printf("read:%d,%d,%d ", c1, c2, c3);
    FILE *a = fopen("s.txt", "a"); fputc('Z', a); fclose(a);
    int c4 = fgetc(h); printf("grow:%d ", c4);
    int v; int r = fscanf(h, "%d", &v); printf("scan:%d ", r);
    r = fscanf(h, " "); printf("ws:%d ", r);
    clearerr(h);
    int c5 = fgetc(h); printf("clear:%d", c5);
    fclose(h);
  `;
  assert.equal(await outC(body), "read:97,98,-1 grow:-1 scan:-1 ws:0 clear:90");
});

test("conv-r1 C: 空文字列の fputs は書き込み不可でも成功する（fprintf と非対称）", async () => {
  const body = `
    FILE *w = fopen("s.txt", "w"); fputs("ab", w); fclose(w);
    FILE *r = fopen("s.txt", "r"); int v, e;
    v = fputs("", r); e = ferror(r); printf("fputs:%d,%d ", v, e); clearerr(r);
    v = fprintf(r, ""); e = ferror(r); printf("fprintf:%d,%d ", v, e); clearerr(r);
    v = fputs("x", r); e = ferror(r); printf("fputsx:%d,%d", v, e);
    fclose(r);
  `;
  assert.equal(await outC(body), "fputs:1,0 fprintf:-1,1 fputsx:-1,1");
});

test("conv-r1 C: fputwc の範囲外は '?' 置換、fgetwc の変換エラーはバイトを消費しない", async () => {
  const body = `
    FILE *f = fopen("w.txt", "w"); int r, e;
    r = fputwc(0xE9, f); e = ferror(f); printf("putE9:%d,%d ", r, e);
    r = fputwc(-1, f); printf("putEOF:%d ", r);
    fclose(f);
    f = fopen("w.txt", "r");
    r = fgetc(f); printf("byte:%d ", r);
    fclose(f);
    f = fopen("w.txt", "wb"); fputc(0xE9, f); fputc(66, f); fclose(f);
    f = fopen("w.txt", "r");
    r = fgetwc(f); e = ferror(f); printf("raw1:%d,%d ", r, e);
    clearerr(f);
    r = fgetwc(f); printf("raw2:%d ", r);
    fseek(f, 1, 0);
    r = fgetwc(f); printf("raw3:%d", r);
    fclose(f);
  `;
  assert.equal(await outC(body), "putE9:233,0 putEOF:0 byte:63 raw1:-1,1 raw2:-1 raw3:66");
});

/* ---------------- C++: 特殊関数 ---------------- */
const runCpp = async (code) => {
  const d = getDefinition("cpp");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const CPP = (body) =>
  `#include <iostream>\n#include <cmath>\nint main() {\n${body}\n return 0;\n}`;
const outCpp = async (body) => {
  const r = await runCpp(CPP(body));
  assert.deepEqual(errors(r), [], `${body} -> ${JSON.stringify(errors(r))}`);
  return r.paths[0].outputs.map((o) => o.text).join("");
};
const errCpp = async (body, pattern) => {
  const r = await runCpp(CPP(body));
  const errs = errors(r);
  assert.ok(errs.some((e) => pattern.test(e)), `${body} -> ${JSON.stringify(errs)}`);
};

test("conv-r1 C++: erf／erfc の ±∞ は極限値を返す（g++ 実測）", async () => {
  assert.equal(
    await outCpp(`std::cout << std::erf(1.0/0.0) << " " << std::erf(-1.0/0.0) << " " << std::erfc(1.0/0.0) << " " << std::erfc(-1.0/0.0);`),
    "1 -1 0 2",
  );
});

test("conv-r1 C++: tgamma(-0.0) は -inf（極の符号は 0 の符号）", async () => {
  assert.equal(await outCpp(`std::cout << std::tgamma(0.0) << " " << std::tgamma(-0.0);`), "inf -inf");
});

test("conv-r1 C++: assoc_legendre は m=0 なら |x|>1 でも多項式値を持つ", async () => {
  assert.equal(
    await outCpp(`std::cout << std::assoc_legendre(2, 0, 1.5) << " " << std::assoc_legendre(0, 0, 2.0) << " " << std::assoc_legendre(2, 0, -1.5);`),
    "2.875 1 2.875",
  );
});

test("conv-r1 C++: zeta(+∞)=1、expint の ±∞ と大きな負引数の精度", async () => {
  assert.equal(await outCpp(`std::cout << std::riemann_zeta(1.0/0.0);`), "1");
  assert.equal(await outCpp(`std::cout << std::expint(-1.0/0.0) << " " << std::expint(1.0/0.0);`), "-0 inf");
  // libstdc++ は x<=-100 で先頭項だけの粗い近似（-3.72008e-46）を返すが、
  // モデルは正確な値（-3.6836e-46）を返す（項目 caution に開示）。
  assert.equal(await outCpp(`std::cout << std::expint(-100.0);`), "-3.6836e-46");
});

test("conv-r1 C++: ellint_1 の k²=1 角は φ の符号で g++ の癖まで再現する", async () => {
  assert.equal(await outCpp(`std::cout << std::ellint_1(1.0, 1.5707963267948966);`), "nan");
  assert.equal(await outCpp(`std::cout << std::ellint_1(1.0, -1.5707963267948966);`), "-38.7182");
  assert.equal(await outCpp(`std::cout << std::comp_ellint_3(1.0, 1.0) << " " << std::comp_ellint_3(-1.0, 1.0);`), "inf inf");
});

test("conv-r1 C++: libstdc++ が domain_error を投げる領域は名前付きで停止する", async () => {
  await errCpp(`std::cout << std::cyl_bessel_j(0.0, -1.0);`, /std::domain_error/);
  await errCpp(`std::cout << std::cyl_bessel_j(-1.0, 1.0);`, /std::domain_error/);
  await errCpp(`std::cout << std::cyl_bessel_i(1.0, -1.0);`, /std::domain_error/);
  await errCpp(`std::cout << std::cyl_bessel_k(2.0, -1.0);`, /std::domain_error/);
  await errCpp(`std::cout << std::cyl_neumann(0.0, -1.0);`, /std::domain_error/);
  await errCpp(`std::cout << std::sph_bessel(2, -1.0);`, /std::domain_error/);
  await errCpp(`std::cout << std::sph_neumann(0, -1.0);`, /std::domain_error/);
  await errCpp(`std::cout << std::comp_ellint_2(1.5);`, /std::domain_error/);
  await errCpp(`std::cout << std::comp_ellint_2(-2.0);`, /std::domain_error/);
  await errCpp(`std::cout << std::comp_ellint_3(1.0, 0.5);`, /std::domain_error/);
  await errCpp(`std::cout << std::comp_ellint_3(2.0, 0.5);`, /std::domain_error/);
  await errCpp(`std::cout << std::ellint_1(2.0, 0.5);`, /std::domain_error/);
  await errCpp(`std::cout << std::ellint_2(2.0, 0.5);`, /std::domain_error/);
  await errCpp(`std::cout << std::ellint_3(2.0, 0.5, 0.5);`, /std::domain_error/);
  await errCpp(`std::cout << std::ellint_3(1.0, 0.5, 1.5707963267948966);`, /std::domain_error/);
  // f 変種も同じ定義域で停止する。
  await errCpp(`std::cout << std::cyl_bessel_jf(0.0f, -1.0f);`, /std::domain_error/);
});

test("conv-r1 C++: 定義域内の値は従来どおり返る（停止の過剰適用がない）", async () => {
  assert.equal(
    await outCpp(`std::cout << std::cyl_bessel_j(0.5, 2.0) << " " << std::cyl_bessel_i(1.0, 1.0) << " " << std::ellint_1(1.0, 0.7) << " " << std::comp_ellint_2(0.5);`),
    "0.513016 0.565159 0.76535 1.46746",
  );
  // 是正した example（定義域外の引数を置き換え）が実行できる。
  assert.equal(await outCpp(`double r = std::comp_ellint_2l(0.5); std::cout << r;`), "1.46746");
  assert.equal(await outCpp(`double r = std::ellint_1l(0.5, 0.25); std::cout << r;`), "0.250647");
});

/* ------------- パーサ：リテラルの内容を構造記号と誤認しない -------------
   文字列・文字リテラル "{" 等の内容はデータであり、波括弧初期化・
   三項演算子のコロン・宣言の初期化子として誤認してはならない
   （共有パーサ peek／C++ の B8 書き換え／三項コロン走査の3箇所を根治）。 */
const runCppSrc = async (src) => {
  const r = await runCpp(src);
  assert.deepEqual(errors(r), [], `${src} -> ${JSON.stringify(errors(r))}`);
  return r.paths[0].outputs.map((o) => o.text).join("");
};
const errCppSrc = async (src, pattern) => {
  const r = await runCpp(src);
  const errs = errors(r);
  assert.ok(errs.some((e) => pattern.test(e)), `${src} -> ${JSON.stringify(errs)}`);
};

test("conv-r1 parser: 文字列 \"{\" は宣言・代入・三項でリテラルとして扱われる", async () => {
  const H = `#include <iostream>\n#include <string>\n`;
  assert.equal(
    await runCppSrc(`${H}int main() { std::string s = "{"; std::cout << s << "\\n"; return 0; }`),
    "{\n",
  );
  assert.equal(
    await runCppSrc(`${H}int main() { std::string s; s = "{"; std::cout << s << "\\n"; return 0; }`),
    "{\n",
  );
  assert.equal(
    await runCppSrc(`${H}int main() { bool b = true; std::string s = b ? "{" : "}"; std::cout << s << "\\n"; return 0; }`),
    "{\n",
  );
  assert.equal(
    await runCppSrc(`${H}int main() { bool b = true; std::string s = b ? ":" : "x"; std::cout << s << "\\n"; return 0; }`),
    ":\n",
  );
  assert.equal(
    await runCppSrc(`${H}int main() { char c = '{'; std::cout << c << "\\n"; return 0; }`),
    "{\n",
  );
});

test("conv-r1 parser: std::format(\"{\") は汎用パースエラーでなく format_error で停止する", async () => {
  const H = `#include <iostream>\n#include <format>\n`;
  await errCppSrc(`${H}int main() { std::cout << std::format("{"); return 0; }`, /std::format_error/);
  await errCppSrc(`${H}int main() { std::cout << std::format("{", 1); return 0; }`, /std::format_error/);
  // 引数位置の記号文字列は値として渡る。
  assert.equal(
    await runCppSrc(`${H}int main() { std::cout << std::format("{}", "}") << std::format("{}", "(") << "\\n"; return 0; }`),
    "}(\n",
  );
});

test("conv-r1 parser: 本物の波括弧初期化は従来どおり動く（B8 書き換えの非回帰）", async () => {
  const H = `#include <iostream>\n#include <string>\n#include <vector>\n`;
  assert.equal(
    await runCppSrc(`${H}int main() { std::vector<int> v; v.assign({1, 2, 3}); std::cout << v.size() << "\\n"; return 0; }`),
    "3\n",
  );
  assert.equal(
    await runCppSrc(`${H}int main() { std::string s = {"ab"}; std::cout << s << "\\n"; return 0; }`),
    "ab\n",
  );
  assert.equal(
    await runCppSrc(`${H}int main() { std::vector<std::string> vs = {"{"}; std::cout << vs[0] << "\\n"; return 0; }`),
    "{\n",
  );
});

test("conv-r1 C++: ranges の nth_element／partial_sort はイテレータ形式でも動く", async () => {
  const H = `#include <iostream>\n#include <vector>\n#include <algorithm>\n#include <ranges>\n`;
  // イテレータ形式（first, 位置, last）。従来は (first, 位置) を範囲と
  // 誤認し「位置が範囲外（未定義動作）」という虚偽の理由で止めていた。
  assert.equal(
    await runCppSrc(`${H}int main() { std::vector<int> v = {9, 3, 7, 1, 8, 2, 6, 5, 4, 0}; std::ranges::nth_element(v.begin(), v.begin() + 4, v.end()); std::cout << v[4] << "\\n"; return 0; }`),
    "4\n",
  );
  assert.equal(
    await runCppSrc(`${H}int main() { std::vector<int> v = {9, 3, 7, 1, 8, 2, 6, 5, 4, 0}; std::ranges::partial_sort(v.begin(), v.begin() + 3, v.end()); std::cout << v[0] << v[1] << v[2] << "\\n"; return 0; }`),
    "012\n",
  );
  // レンジ形式（範囲, 位置）は従来どおり。
  assert.equal(
    await runCppSrc(`${H}int main() { std::vector<int> v = {9, 3, 7, 1, 8, 2, 6, 5, 4, 0}; std::ranges::nth_element(v, v.begin() + 4); std::cout << v[4] << "\\n"; return 0; }`),
    "4\n",
  );
  // 範囲とイテレータを混ぜた不正な組み合わせは、比較関数・射影のせいに
  // せず、組み合わせ自体が未対応の形式であることを名指して止める。
  await errCppSrc(
    `${H}int main() { std::vector<int> v = {3, 1, 2}; std::ranges::partial_sort(v, v.begin() + 1, v.end()); return 0; }`,
    /引数の組み合わせが未対応の形式です/,
  );
});

test("conv-r1 C++: std::format の # 代替形式は精度0でも小数点を保持する", async () => {
  const H = `#include <iostream>\n#include <format>\n`;
  const one = async (expr) =>
    runCppSrc(`${H}int main() { std::cout << ${expr} << "\\n"; return 0; }`);
  // 実 g++ 13.3 実測："2."／"1.e+03"。従来は小数点が落ちていた。
  assert.equal(await one(`std::format("{:#.0f}", 2.0)`), "2.\n");
  assert.equal(await one(`std::format("{:#.0f}", 2.5)`), "2.\n");
  assert.equal(await one(`std::format("{:#.0f}", -2.5)`), "-2.\n");
  assert.equal(await one(`std::format("{:#.0e}", 1234.0)`), "1.e+03\n");
  assert.equal(await one(`std::format("{:#08.0f}", 2.0)`), "0000002.\n");
  // # なし・精度あり・g 形は従来どおり。
  assert.equal(await one(`std::format("{:.0f}", 2.0)`), "2\n");
  assert.equal(await one(`std::format("{:#.2f}", 2.0)`), "2.00\n");
  assert.equal(await one(`std::format("{:#.0g}", 2.0)`), "2.\n");
});

test("conv-r1 C++: std::format のポインタは正直な未対応で止まる（'p' は正規の型）", async () => {
  const H = `#include <iostream>\n#include <format>\n`;
  // 'p' は std::format の正規の書式型であり、「不明な書式型」という
  // 虚偽の理由で止めてはならない。モデルは実アドレスを保持しないため、
  // ポインタの書式化は理由を名指した未対応として止める（項目 caution
  // にも開示）。
  await errCppSrc(
    `${H}int main() { int x = 42; std::cout << std::format("{:p}", &x); return 0; }`,
    /ポインタの書式化は未対応です/,
  );
  await errCppSrc(
    `${H}int main() { int x = 42; std::cout << std::format("{}", &x); return 0; }`,
    /ポインタの書式化は未対応です/,
  );
  await errCppSrc(
    `${H}int main() { char buf[8] = "hi"; std::cout << std::format("{:p}", buf); return 0; }`,
    /ポインタの書式化は未対応です/,
  );
  // 数値・bool・文字列への 'p' は実環境どおり format_error。
  await errCppSrc(`${H}int main() { std::cout << std::format("{:p}", 42); return 0; }`, /std::format_error/);
  await errCppSrc(`${H}int main() { std::cout << std::format("{:p}", 1.5); return 0; }`, /std::format_error/);
  await errCppSrc(`${H}int main() { std::cout << std::format("{:p}", true); return 0; }`, /std::format_error/);
  // char 配列の既定形は文字列として書式化される（従来どおり）。
  assert.equal(
    await runCppSrc(`${H}int main() { char buf[8] = "hi"; std::cout << std::format("{}", buf) << "\\n"; return 0; }`),
    "hi\n",
  );
});

test("conv-r1 C++: std::format の {:c} は既定で左寄せ（文字の既定配置）", async () => {
  const H = `#include <iostream>\n#include <format>\n`;
  const one = async (expr) =>
    runCppSrc(`${H}int main() { std::cout << ${expr} << "\\n"; return 0; }`);
  // 実 g++ 13.3 実測："A    "（整数引数でも 'c' 型は文字として左寄せ）。
  // 従来は整数の既定配置（右寄せ）で "    A" になっていた。
  assert.equal(await one(`std::format("{:5c}", 65)`), "A    \n");
  assert.equal(await one(`std::format("{:5c}", 'A')`), "A    \n");
  assert.equal(await one(`std::format("{:>5c}", 65)`), "    A\n");
  assert.equal(await one(`std::format("{:5d}", 65)`), "   65\n");
});
