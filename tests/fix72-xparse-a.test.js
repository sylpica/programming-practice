// B72-XPARSE-A（修正バッチ72・XPARSE-A レーン）
// 第28試行（conv-r29）の XPARSE-A 固有欠陥3件＋候補裁定への是正の回帰テスト：
//   XPARSE-A-R29-01（P2）：文として成立しない式文（CS0201 形）を
//     無言で受理して捨てていた。式文の検証を文パーサと for の
//     初期化部・更新部へ入れ、CS0201 として名指しで停止する。
//   XPARSE-A-R29-02（P2）：標準エスケープ \a が共有字句解析の表に
//     無く、正当な文字列・文字リテラルを虚偽拒否していた。C# の
//     ときだけ表へ \a（U+0007）を足し、他方言の受理は変えない。
//   XPARSE-A-R29-03（P3）：実数リテラルの末尾ドット形（5.／5.e2）を
//     字句レベルで受理していた。C# のときだけ小数点の後に数字を
//     必須とし、ドットをメンバーアクセスとして分離する。
//   UC-XPARSE-A-R29-02（候補→欠陥化・是正）：範囲演算子 1..2 への
//     虚偽原因（「数値リテラルの書き方が不正」）と、末尾インデックス
//     a[^1] の断片表示を、演算子そのものの名指し停止へ改めた。
//   UC-XPARSE-A-R29-01 付随（候補→是正）：goto／throw 文が「型 goto
//     の宣言は未対応です」と宣言扱いで止まっていた文言を、文その
//     ものの名指しへ改めた（停止自体は従来どおり）。
// 期待挙動の正は実 csc 8.0.428（Roslyn）の実測：
//   式文14形は全て CS0201、\a は受理（値は U+0007）、\q は CS1009、
//   \e は CS8652、5.; は CS1001、5.e2 は CS1061、.5e1 は受理。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    assert.ok(loaded && !(loaded.failed && loaded.failed.length), `${id} 高度差分の読み込みに失敗`);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
async function run(id, code) {
  const d = await ready(id);
  const model = structuredClone(d.model.defaults);
  return d.simulate(code, model);
}
const errOf = (r) => r.error ?? r.paths?.find((p) => p.error)?.error ?? null;
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const ok = async (id, code, expected) => {
  const r = await run(id, code);
  assert.equal(errOf(r), null, `${id}: ${code} => ${errOf(r)?.message}`);
  if (expected) assert.deepEqual(outs(r), expected, `${id}: ${code}`);
};
const ng = async (id, code, msgPart, category) => {
  const r = await run(id, code);
  assert.ok(errOf(r), `${id}: 受理されてしまった: ${code}`);
  if (msgPart) assert.ok((errOf(r).message || "").includes(msgPart), `${id}: ${code} => ${errOf(r).message}`);
  if (category) assert.equal(errOf(r).category, category, `${id}: ${code} => ${errOf(r).category}`);
};

const CS = "csharp";

// ---- R29-01：CS0201 形の式文は全て名指しで停止する ----
test("B72 XPARSE-A-01: 文として成立しない式文（CS0201）を拒否する", async () => {
  const bad = [
    `int x = 5; x == 5;`,
    `int x = 5; x + 1;`,
    `5;`,
    `int x = 5; x;`,
    `string s = "a"; s.Length;`,
    `int x = 5; -x;`,
    `int[] a = {1}; a[0];`,
    `int x = 5; x > 3 ? 1 : 2;`,
    `bool b = true; b && true;`,
    `double x = 1.5; (int)x;`,
    `"hello";`,
    `(5);`,
    `true;`,
    `int x = 5; -x + 1;`,
    // 文位置の各所でも同じく対象（波括弧なし本体・for の初期化部／更新部）
    `int x = 5; if (x > 3) x + 1;`,
    `int x = 5; while (x > 10) x;`,
    `for (int i = 0; i < 3; i + 1) {}`,
    `for (0; false; ) {}`,
  ];
  for (const code of bad) await ng(CS, code, "CS0201", "SyntaxError");
});

test("B72 XPARSE-A-01: 文として正当な式文は従来どおり受理される", async () => {
  await ok(CS, `int x = 5; x++; Console.WriteLine(x);`, ["6"]);
  await ok(CS, `int x = 5; ++x; Console.WriteLine(x);`, ["6"]);
  await ok(CS, `int x = 5; x--; Console.WriteLine(x);`, ["4"]);
  await ok(CS, `int x = 5; --x; Console.WriteLine(x);`, ["4"]);
  await ok(CS, `int x = 5; x = 9; Console.WriteLine(x);`, ["9"]);
  await ok(CS, `int x = 5; x += 2; Console.WriteLine(x);`, ["7"]);
  await ok(CS, `int[] a = {1}; a[0]++; Console.WriteLine(a[0]);`, ["2"]);
  await ok(CS, `string s = "a"; s.ToString(); Console.WriteLine(1);`, ["1"]);
  await ok(CS, `int x = 5; if (x > 3) x++; Console.WriteLine(x);`, ["6"]);
  await ok(CS, `int s = 0; for (int i = 0; i < 3; i++, s += 10) {} Console.WriteLine(s);`, ["30"]);
  // 対照：C／C++ では任意の式文が正当（検証は C# のみ）
  await ok("c", `int main() { int x = 5; x == 5; printf("%d", x); return 0; }`, ["5"]);
  await ok("cpp", `int main() { int x = 5; x == 5; std::cout << x; return 0; }`, ["5"]);
  await ok("javascript", `let x = 5; x == 5; console.log(1);`, ["1"]);
});

// ---- R29-02：\a は C# で受理され、値は U+0007 ----
test("B72 XPARSE-A-02: 標準エスケープ \\a が受理される", async () => {
  await ok(CS, `char c = '\\a'; Console.WriteLine((int)c);`, ["7"]);
  await ok(CS, `string s = "\\a"; Console.WriteLine(s.Length);`, ["1"]);
  await ok(CS, `string s = "a\\ab"; Console.WriteLine(s.Length);`, ["3"]);
  await ok(CS, `string s = "\\a\\b\\f\\v\\r"; Console.WriteLine(s.Length);`, ["5"]);
  // 対照：不正エスケープと未対応エスケープの停止は不変
  await ng(CS, `string s = "\\q";`, "未確認の文字エスケープ", "未対応");
  await ng(CS, `string s = "\\e";`, "未確認の文字エスケープ", "未対応");
  // 対照：JS の \a は従来どおり名指し停止（受理を変えない）
  await ng("javascript", `let s = "\\a"; console.log(s);`, "未確認の文字エスケープ", "未対応");
});

// ---- R29-03：末尾ドット形は拒否、正当な実数形は受理 ----
test("B72 XPARSE-A-03: 実数リテラルの末尾ドット形を拒否する", async () => {
  await ng(CS, `double d = 5.;`, "メンバー名が必要です", "SyntaxError");
  await ng(CS, `Console.WriteLine(5.);`, "メンバー名が必要です", "SyntaxError");
  // 実 csc は CS1061（メンバー e2 が無い）で拒否する形と結論・帰属が一致
  await ng(CS, `double d = 5.e2;`, "e2", "CompileError");
  await ok(CS, `Console.WriteLine(.5e1);`, ["5"]);
  await ok(CS, `double d = .5; Console.WriteLine(d);`, ["0.5"]);
  await ok(CS, `double d = 5.5; Console.WriteLine(d);`, ["5.5"]);
  await ok(CS, `double d = 5.0e2; Console.WriteLine(d);`, ["500"]);
  // 対照：C／JS では 5. は正当なリテラル（字句変更は C# のみ）
  await ok("c", `int main() { double d = 5.; printf("%f", d); return 0; }`, ["5.000000"]);
  await ok("javascript", `console.log(5.);`, ["5"]);
});

// ---- UC-02（欠陥化・是正）：範囲／末尾インデックスは名指し停止 ----
test("B72 XPARSE-A UC-02: 範囲演算子と末尾インデックスを名指しで止める", async () => {
  await ng(CS, `int[] a = {1,2,3}; Console.WriteLine(a[1..2].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, `int[] a = {1,2,3}; Console.WriteLine(a[1..3].Length);`, "範囲演算子（..）", "未対応");
  await ng(CS, `int[] a = {1,2,3}; Console.WriteLine(a[^1]);`, "末尾からのインデックス（^）", "未対応");
  // 対照：括弧内の XOR は従来どおり受理される
  await ok(CS, `int[] a = {1,2,3}; int x = 0; Console.WriteLine(a[x ^ 1]);`, ["2"]);
});

// ---- UC-01 付随（是正）：goto／throw は文そのものを名指す ----
test("B72 XPARSE-A UC-01: goto 文・throw 文の名指し停止", async () => {
  await ng(CS, `goto L; L: Console.WriteLine(1);`, "goto 文", "未対応");
  await ng(CS, `throw new Exception();`, "throw 文", "未対応");
});

// ---- 保持候補の状態ピン（裁定：保持。結論は不変であること） ----
test("B72 XPARSE-A UC保持: UC-03／04／05 は状態不変", async () => {
  // UC-03：ToString() の引数位置は関数被覆（XFUNC 系）の裁定事項として保持
  await ng(CS, `int x = 5; Console.WriteLine(x.ToString());`, "この関数は説明に対応していません");
  // UC-04：トップレベル return 値はプログラムモデル（void Main）の裁定事項として保持
  await ng(CS, `return 5;`, "CS0127", "CompileError");
  // UC-05：未知型・不在メンバーの停止結論は csc と一致（文言の帰属のみの差）として保持
  await ng(CS, `INT x = 5;`, "未対応", "未対応");
  // バッチ98ゲート修正（期待値是正・実オラクル証拠あり）：s.length は
  // バッチ98 B家族4（F22-XSEM-01）で非呼び出しメンバーアクセスの
  // 不存在メンバーが CS1061 へ是正されたため、ピンを実 csc に合わせる。
  // 実 Roslyn csc 8.0.428 実測（2026-12-03、work/fix98/csc-oracle）：
  //   error CS1061: 'string' does not contain a definition for 'length'
  // 停止結論自体は不変（従来どおり受理されない）。
  await ng(CS, `string s = "a"; Console.WriteLine(s.length);`, "'String' に 'length' の定義がありません（CS1061）", "CompileError");
});
