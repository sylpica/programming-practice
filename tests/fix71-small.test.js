// 修正バッチ71・スモールレーン回帰テスト（土台 46501b7）
// 対象:
// - SMALL-REST-R28-01（P2）: AHK の裸の単独クラス指定で Number／
//   RegExMatchInfo が変数名に化け双方向に誤分岐していた。クラス名集合を
//   semantics-advanced.js の AHK_CATCH_CLASS_NAMES（全24件）へ一本化し、
//   パーサ側 parseCatchParams と runTry 側判定の一致を全数列挙で固定する。
// - SMALL-REST-R28-02（P3）: AHK Sort の U が CL で重複除去しなかった
//   （重複除去キーの三項演算で caseSense が locale 分岐を遮蔽）。
// - SMALL-REST-R28-03（P3）: UV の elseIf_v2／else_v2 決定行検出が正確な
//   綴りのみで、変形6表記が if 偽経路で黙って飛ばされた。
// - CFAM-CC-R28-01（P3）: main 関数の引数名位置に予約語照合が届かず、
//   実コンパイラが拒否するキーワード名（C++ 83語／C 33語）を受理した。
//   実 gcc／g++ 13.3.0 の全数実測（受理形は型指定子として解釈される形）
//   とアプリの受理可否が一致することを固定する。
// - R-R28-01（P3）: formatC の mode が長さ>1 を黙って先頭要素で受理
//   していた（実 R 4.3.3 は "the condition has length > 1" で停止）。
//   同型確認で marks／drop0trailing の長さ>1、digits／width の長さ0
//   文言も実 R に合わせた。replace.zero／big.interval／preserve.width の
//   長さ>1 は実 R も受理するため対象外であることを対照で固定する。
// - XFUNC-FX-R28-01（P2）: IsError がエラーになりうる派生未確定値を
//   具体値 false に誤確定していた。生産者のエラー可能性（__fxMayError）
//   ＋ fxMayError の構造走査で是正し、対照形の false 確定は維持する。
// - DOCS-R28-01（P3）: 統合報告書70 のレーン数「20」の内訳を
//   「CP1 の17＋ij-c＋フィニッシャー2」で一意に定まるよう是正。
// 候補裁定:
// - UC-G03-R28-01: 確定（欠陥ではない）。"any" は Error クラスではなく
//   全捕捉指定子であり、正本集合 AHK_CATCH_CLASS_NAMES に含めて設計と
//   して確定した（本ファイルの集合列挙テストが機械検証になる）。
// - UC-G03-R28-02: 保持（AHK クラス名集合とは無関係のメソッド表の
//   非対称。別ディスパッチ経路の消費を静的に確定できず、誤値の実証も
//   ないため欠陥化しない）。
// - UC-SMALL-REST-R28-01／02／03: 保持（一次情報で確定できない境界形・
//   MemoryError の不在・Error 階層の深さ。現行挙動をピンするに留める）。
// - UC-R-R28-01: 保持（format の長さ>1 は両者とも停止し文言差のみ。
//   文言差のみを欠陥とする境界が未確定のため現行文言をピン）。
// - UC-XFUNC-FX-R28-01〜04: 保持（いずれも一様未確定で誤確定なし。
//   現行の未確定挙動をピン）。
// - UC-DOCS-R28-01: 保持（§5 の将来形は実測値自体が裏付け済みで、
//   計画文の残存か定型か文書内だけでは確定できない）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { applyAdvancedEngine as applyC } from "../js/types/c/advanced-engine.js";
import { applyAdvancedEngine as applyCpp } from "../js/types/cpp/advanced-engine.js";
import { AHK_CATCH_CLASS_NAMES } from "../js/types/autohotkey/semantics-advanced.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded?.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const h = em.applyAdvancedEngine(d, merged);
      if (h && h !== d) {
        if (typeof h.scan === "function") d.scan = h.scan;
        if (typeof h.simulate === "function") d.simulate = h.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}

/* ================= AHK: SMALL-REST-R28-01 ================= */

const ahk = await ready("autohotkey");
const runAhk = (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const ahkErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
async function ahkVal(code, name = "x") {
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
  return r.paths[0].vars[name];
}
const catchProg = (throwStmt, catchHead) =>
  `x := 0\nTry {\n ${throwStmt}\n} ${catchHead} {\n x := 1\n}`;

test("R28-01: クラス名集合の正本は24件で、パーサ側に独自集合が残っていない", () => {
  assert.equal(AHK_CATCH_CLASS_NAMES.size, 24);
  const src = readFileSync(new URL("../js/types/autohotkey/index.js", import.meta.url), "utf8");
  assert.ok(!src.includes("AHK_ERROR_CLASS_NAMES"), "パーサ側の独自集合が残存している");
  assert.ok(src.includes("AHK_CATCH_CLASS_NAMES.has"), "パーサが正本集合を参照していない");
});

test("R28-01: 裸の単独クラス指定が全24件でクラスとして働く（全数列挙）", async () => {
  // [クラス名, そのクラスで受ける送出文]
  const cases = [
    ["Any", `Throw "s"`],
    ["Error", `Throw Error("m")`],
    ["TypeError", `Throw TypeError("m")`],
    ["ValueError", `Throw ValueError("m")`],
    ["IndexError", `Throw IndexError("m")`],
    ["KeyError", `Throw KeyError("m")`],
    ["MemberError", `Throw MemberError("m")`],
    ["OSError", `Throw OSError("m")`],
    ["ZeroDivisionError", `Throw ZeroDivisionError("m")`],
    ["TargetError", `Throw TargetError("m")`],
    ["UnsetError", `Throw UnsetError("m")`],
    ["UnsetItemError", `Throw UnsetItemError("m")`],
    ["MethodError", `Throw MethodError("m")`],
    ["PropertyError", `Throw PropertyError("m")`],
    ["TimeoutError", `Throw TimeoutError("m")`],
    ["String", `Throw "s"`],
    ["Integer", `Throw 42`],
    ["Float", `Throw 1.5`],
    ["Number", `Throw 42`],
    ["Array", `Throw [1]`],
    ["Map", `Throw Map("k", 1)`],
    ["Object", `Throw {a: 1}`],
  ];
  for (const [cls, stmt] of cases)
    assert.equal(await ahkVal(catchProg(stmt, `Catch ${cls}`)), 1, `Catch ${cls}`);
  // Buffer と RegExMatchInfo は事前に値を作る形で確認する。
  assert.equal(
    await ahkVal(`x := 0\nb := Buffer(4)\nTry {\n Throw b\n} Catch Buffer {\n x := 1\n}`),
    1,
  );
  assert.equal(
    await ahkVal(`x := 0\nRegExMatch("abc123", "\\d+", &m)\nTry {\n Throw m\n} Catch RegExMatchInfo {\n x := 1\n}`),
    1,
  );
  // 集合の全要素を列挙で使い切ったこと（Buffer／RegExMatchInfo を含め24件）。
  assert.equal(cases.length + 2, AHK_CATCH_CLASS_NAMES.size);
});

test("R28-01: 裸形の双方向の誤分岐が解消し、大小変形・変数名形は不変", async () => {
  // 受けるべきでない値は受けない（従来は Error 既定に化けて誤って受けた）。
  for (const [stmt, cls] of [
    [`Throw Error("m")`, "Number"],
    [`Throw Error("m")`, "RegExMatchInfo"],
    [`Throw 42`, "Float"],
    [`Throw ValueError("m")`, "TypeError"],
    [`Throw "s"`, "Integer"],
  ]) {
    const r = await runAhk(catchProg(stmt, `Catch ${cls}`));
    assert.ok(ahkErr(r), `${cls} は受けるべきでない: ${stmt}`);
  }
  // Number は小数も受ける（公式 Try.htm の形）。
  assert.equal(await ahkVal(catchProg(`Throw 1.5`, "Catch Number")), 1);
  // 大小変形もクラスとして働く。
  assert.equal(await ahkVal(catchProg(`Throw 42`, "Catch number")), 1);
  assert.equal(
    await ahkVal(`x := 0\nRegExMatch("abc123", "\\d+", &m)\nTry {\n Throw m\n} Catch REGEXMATCHINFO {\n x := 1\n}`),
    1,
  );
  // クラス名でない単独識別子は従来どおり変数名（Error のみを受けて束縛）。
  const r = await runAhk(`x := ""\nTry {\n Throw Error("hello")\n} Catch e {\n x := e.Message\n}`);
  assert.equal(ahkErr(r), null);
  assert.equal(r.paths[0].vars.x, "hello");
  const r2 = await runAhk(catchProg(`Throw 42`, "Catch Banana"));
  assert.ok(ahkErr(r2), "Banana は変数名として扱われ数値は受けない");
});

test("R28-01保持ピン: MemoryError は正直停止のまま（UC-SMALL-REST-R28-02）", async () => {
  const r = await runAhk(`x := MemoryError("m")`);
  assert.ok(ahkErr(r), "MemoryError は未対応として停止するはず");
});

/* ================= AHK: SMALL-REST-R28-02 ================= */

test("R28-02: Sort の U が CL で大小同一視の重複除去をする", async () => {
  const dedup = async (s, opt) => ahkVal(`x := Sort("${s}", "${opt}")`, "x");
  // CL: 比較で等しい組は重複除去される（安定順序で先行要素が残る）。
  assert.equal(await dedup("Ä`nä`na", "U CL"), "a\nÄ");
  assert.equal(await dedup("B`nb`na", "U CL"), "a\nB");
  // 対照: C（大小区別）では両方残り、既定（Off）では ASCII 折り畳みで除去。
  assert.equal(await dedup("B`nb`na", "U C"), "B\na\nb");
  assert.equal(await dedup("B`nb`na", "U"), "a\nB");
});

/* ================= UV: SMALL-REST-R28-03 ================= */

const uv = await ready("uivision");
const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
const runUv = (cmds) =>
  uv.simulate(JSON.stringify({ Name: "m", Commands: cmds }), structuredClone(uv.model.defaults));
const uvErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const uvOut = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);

test("R28-03: 変形6表記が if 偽経路で決定行として名前を挙げて止まる（全列挙）", async () => {
  for (const name of ["ElseIf_V2", "ELSEIF_V2", "elseif_v2", "Else_V2", "ELSE_V2", "else_V2"]) {
    const head = name.toLowerCase().startsWith("elseif") ? cmd(name, "true") : cmd(name);
    const r = await runUv([cmd("if", "false"), cmd("echo", "a"), head, cmd("echo", "b"), cmd("end")]);
    assert.equal(
      uvErr(r)?.message,
      "このコマンドは説明に対応していません：" + name,
      name + " -> " + JSON.stringify(uvErr(r)),
    );
    assert.deepEqual(uvOut(r), [], name + " の分岐本文は実行されない");
  }
  // 正確な綴りと古典形は不変。
  const r1 = await runUv([cmd("if", "false"), cmd("echo", "a"), cmd("else_v2"), cmd("echo", "b"), cmd("end")]);
  assert.equal(uvErr(r1)?.message, "このコマンドは説明に対応していません：else_v2");
  const r2 = await runUv([cmd("if", "false"), cmd("echo", "a"), cmd("elseIf", "true"), cmd("echo", "b"), cmd("end")]);
  assert.equal(uvErr(r2), null);
  assert.deepEqual(uvOut(r2), ["b"]);
});

/* ================= C/C++: CFAM-CC-R28-01 ================= */

const ccDefs = {};
const runCC = async (lang, code) => {
  if (!ccDefs[lang]) {
    const d = getDefinition(lang);
    const adv = await loadAdvanced(d);
    const merged = mergeCatalog(d, adv);
    if (lang === "c") applyC(d, merged); else applyCpp(d, merged);
    d.reference = merged.reference;
    ccDefs[lang] = d;
  }
  return ccDefs[lang].simulate(code, structuredClone(ccDefs[lang].model.defaults));
};
const ccErrs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const ccOut = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const mainProg = (params) => `#include <stdio.h>\nint main(${params}) { printf("%d", 5); return 0; }`;
const ccAccepted = async (lang, params) => {
  const r = await runCC(lang, mainProg(params));
  return ccErrs(r).length === 0 && ccOut(r).join("") === "5";
};

// C++20 キーワード93語（fix70-cc と同じ表）。
const CPP20_KEYWORDS = [
  "alignas", "alignof", "asm", "auto", "bool", "break", "case", "catch",
  "char", "char8_t", "char16_t", "char32_t", "class", "concept", "const",
  "consteval", "constexpr", "constinit", "continue", "co_await",
  "co_return", "co_yield", "decltype", "default", "delete", "do",
  "double", "else", "enum", "explicit", "export", "extern", "false",
  "float", "for", "friend", "goto", "if", "inline", "int", "long",
  "mutable", "namespace", "new", "noexcept", "nullptr", "operator",
  "private", "protected", "public", "register", "reinterpret_cast",
  "requires", "return", "short", "signed", "sizeof", "static",
  "static_assert", "static_cast", "struct", "switch", "synchronized",
  "template", "this", "thread_local", "throw", "true", "try", "typedef",
  "typeid", "typename", "union", "unsigned", "using", "virtual", "void",
  "volatile", "wchar_t", "while",
  "and", "and_eq", "bitand", "bitor", "compl", "const_cast", "dynamic_cast",
  "not", "not_eq", "or", "or_eq", "xor", "xor_eq",
];
// 実 g++ が int <kw> を受理する10語（型指定子・参照として解釈される形）。
const CPP_MAIN_ACCEPT = new Set([
  "const", "long", "register", "short", "signed", "unsigned", "volatile",
  "and", "bitand", "synchronized",
]);
const C17_KEYWORDS = [
  "auto", "break", "case", "char", "const", "continue", "default", "do",
  "double", "else", "enum", "extern", "float", "for", "goto", "if", "int",
  "long", "register", "return", "short", "signed", "sizeof", "static",
  "struct", "switch", "typedef", "union", "unsigned", "void", "volatile",
  "while", "inline", "restrict", "_Alignas", "_Alignof", "_Atomic",
  "_Bool", "_Complex", "_Generic", "_Imaginary", "_Noreturn",
  "_Static_assert", "_Thread_local",
];
// 実 gcc が int <kw> を受理する11語。
const C_MAIN_ACCEPT = new Set([
  "const", "inline", "long", "register", "short", "signed", "unsigned",
  "volatile", "_Atomic", "_Complex", "_Noreturn",
]);

test("CFAM-CC-R28-01: C++ main 引数名の受理可否が実 g++ と全数一致（93語）", async () => {
  assert.equal(CPP20_KEYWORDS.length, 93);
  for (const kw of CPP20_KEYWORDS)
    assert.equal(
      await ccAccepted("cpp", `int ${kw}`),
      CPP_MAIN_ACCEPT.has(kw),
      `cpp int ${kw}`,
    );
});

test("CFAM-CC-R28-01: C main 引数名の受理可否が実 gcc と全数一致（44語）", async () => {
  assert.equal(C17_KEYWORDS.length, 44);
  for (const kw of C17_KEYWORDS)
    assert.equal(
      await ccAccepted("c", `int ${kw}`),
      C_MAIN_ACCEPT.has(kw),
      `c int ${kw}`,
    );
});

test("CFAM-CC-R28-01: 引数位置の一般形と正当な形の対照", async () => {
  // 第1・第2引数とも照合が届く。
  assert.equal(await ccAccepted("cpp", "int co_await, char **argv"), false);
  assert.equal(await ccAccepted("cpp", "int argc, char **co_await"), false);
  // 配列引数・途中位置のキーワードも拒否する。
  assert.equal(await ccAccepted("c", "int while[3]"), false);
  assert.equal(await ccAccepted("cpp", "int co_await x"), false);
  // 正当な形は受理する（型指定子として解釈される形を含む）。
  assert.equal(await ccAccepted("cpp", "int argc, char **argv"), true);
  assert.equal(await ccAccepted("cpp", "void"), true);
  assert.equal(await ccAccepted("cpp", "int argc, char **const"), true);
  assert.equal(await ccAccepted("c", "const int"), true);
  assert.equal(await ccAccepted("cpp", "long long"), true);
  // C ではキーワードでない語（bool／co_await）は識別子として受理する。
  assert.equal(await ccAccepted("c", "int bool"), true);
  assert.equal(await ccAccepted("c", "int co_await"), true);
  // C++ の _Complex は保持裁定（UC-CFAM-CC-R27-01）の範囲で受理のまま。
  assert.equal(await ccAccepted("cpp", "int _Complex"), true);
});

/* ================= R: R-R28-01 ================= */

const dR = await ready("r");
const runR = (code) => dR.simulate(code, structuredClone(dR.model.defaults));
const rErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const rMsg = async (code) => {
  const r = await runR(code);
  return rErr(r)?.message ?? null;
};
const rVal = async (code) => {
  const r = await runR(code);
  assert.equal(rErr(r), null, code + " -> " + JSON.stringify(rErr(r)));
  return r.paths[0].vars.x;
};

test("R-R28-01: formatC の mode の長さ>1／長さ0／NA が実 R の文言で停止する", async () => {
  assert.equal(await rMsg(`x <- formatC(1.234, mode=c('double','integer'), digits=2)`), "the condition has length > 1");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=c('integer','double'), digits=2)`), "the condition has length > 1");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=c('x','y'), digits=2)`), "the condition has length > 1");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=character(0), digits=2)`), "argument is of length zero");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=NA_character_, digits=2)`), "missing value where TRUE/FALSE needed");
  // 通常形は不変。
  assert.deepEqual(await rVal(`x <- formatC(1.234, mode='integer', digits=2)`), ["  1"]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, digits=2)`), ["1.2"]);
});

test("R-R28-01同型: marks／drop0trailing の長さ>1 と digits／width の長さ0", async () => {
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=c(',','.'), digits=2)`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=c('',''), digits=2)`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- formatC(1.234, decimal.mark=c('.',','), digits=2)`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- formatC(0.001234, small.mark=c(' ','.'), digits=4)`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- formatC(1.200, drop0trailing=c(TRUE,FALSE), digits=3)`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- formatC(1.200, drop0trailing=c(TRUE,FALSE,TRUE), digits=3)`), "'length = 3' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- formatC(1.234, digits=numeric(0))`), "argument is of length zero");
  assert.equal(await rMsg(`x <- formatC(1.234, width=numeric(0), digits=2)`), "argument is of length zero");
  // 実 R も受理する長さ>1 は対象外（先頭要素使用／match.arg の受理）。
  assert.equal(await rMsg(`x <- formatC(0, replace.zero=c(TRUE,FALSE), digits=2)`), null);
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=',', big.interval=c(3,4), digits=2)`), null);
  assert.equal(await rMsg(`x <- formatC(1.234, preserve.width=c('common','none'), digits=2)`), null);
  // 保持ピン（UC-R-R28-01）: format の長さ>1 は停止するが文言は現行のまま。
  assert.equal(await rMsg(`x <- formatC(1.234, format=c('f','e'), digits=2)`), "missing value where TRUE/FALSE needed");
});

/* ================= FX: XFUNC-FX-R28-01 ================= */

const paDef = getDefinition("powerapps");
{
  const loaded = await loadAdvanced(paDef);
  const merged = mergeCatalog(
    { reference: paDef.reference, templates: paDef.templates, glossary: paDef.glossary || [] },
    loaded,
  );
  paDef.__catalogReference = merged.reference;
  if (loaded?.engineModule?.applyAdvancedEngine) {
    const hooked = loaded.engineModule.applyAdvancedEngine(paDef, merged);
    if (hooked && hooked !== paDef) {
      if (typeof hooked.scan === "function") paDef.scan = hooked.scan;
      if (typeof hooked.simulate === "function") paDef.simulate = hooked.simulate;
    }
  }
}
const LIFT = { operations: 100000000, milliseconds: 120000 };
const paModel = () => {
  const m = structuredClone(paDef.model.defaults);
  m.controls.In1 = { Text: { kind: "unknown", source: "入力1", id: "in1" }, Default: "" };
  m.controls.In2 = { Text: { kind: "unknown", source: "入力2", id: "in2" }, Default: "" };
  return m;
};
const paRun = (code) => paDef.simulate(code, paModel(), LIFT);
const paErrs = (r) => [r.error?.message, ...(r.paths || []).map((p) => p.error?.message)].filter(Boolean);
const pathsX = async (code) => {
  const r = await paRun(code);
  assert.deepEqual(paErrs(r), [], code);
  return (r.paths || []).map((p) => p.vars?.x).sort((a, b) => a - b);
};
const pairX = (a, b) => pathsX(`Set(x, 0); If(${a}, Set(x, x + 2)); If(${b}, Set(x, x + 1)); Set(v, x)`);
const directY = async (code) => {
  const r = await paRun(code);
  assert.deepEqual(paErrs(r), [], code);
  return (r.paths || []).map((p) => p.vars?.y);
};
const U = "In1.Text";
const LU = `Len(${U})`;
const E0 = `Left(${U}, 0)`;

test("XFUNC-FX-R28-01: IsError がエラー可能型の派生未確定値を未確定に返す（生産者の一般形）", async () => {
  for (const expr of [
    `Value(${U})`,
    `ParseJSON(${U})`,
    `10 / Value(${U})`,
    `DateValue(${U})`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, `${LU} = 0`), [0, 1, 2, 3], expr);
  // 直接値でも具体値 false を格納しない。
  const ys = await directY(`Set(y, IsError(Value(${U})))`);
  assert.ok(ys.length >= 1 && ys.every((v) => v && typeof v === "object" && v.kind === "unknown"), JSON.stringify(ys));
  // 検証イディオムの形で真分岐が黙って消えない。
  assert.deepEqual(
    await pathsX(`Set(x, 0); If(IsError(Value(${U})), Set(x, 2)); Set(v, x)`),
    [0, 2],
  );
  // 等価定義の合成表面は従来どおり未確定。
  assert.deepEqual(await pairX(`IsBlankOrError(Value(${U}))`, `${LU} = 0`), [0, 1, 2, 3]);
});

test("XFUNC-FX-R28-01対照: false 確定が正しい形と具体値挙動は壊さない", async () => {
  for (const expr of [
    `Left(${U}, 2)`,
    `Value(${E0})`,
    `IfError(Value(${U}), 7)`,
    `${U}`,
    `${LU} / 2`,
  ])
    assert.deepEqual(await pairX(`IsError(${expr})`, `${LU} = 0`), [0, 1], expr);
  assert.deepEqual(await directY(`Set(y, IsError(Value("abc")))`), [true]);
  assert.deepEqual(await directY(`Set(y, IsError(1/0))`), [true]);
  assert.deepEqual(await directY(`Set(y, IsError(42))`), [false]);
});

test("XFUNC-FX保持ピン: 候補4件は一様未確定のまま（UC-XFUNC-FX-R28-01〜04）", async () => {
  assert.deepEqual(await pairX(`IsBlank(Left(${U}, ${LU} - ${LU}))`, `${LU} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(${LU})`, `${LU} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlank(Replace(${U}, 1, 0, ${E0}))`, `${LU} = 0`), [0, 1, 2, 3]);
  assert.deepEqual(await pairX(`IsBlankOrError(ParseJSON(${E0}))`, `${LU} = 0`), [0, 1, 2, 3]);
});

/* ================= DOCS: DOCS-R28-01 ================= */

test("DOCS-R28-01: 統合報告書70 のレーン数内訳が一意に定まる", () => {
  const doc = readFileSync(
    new URL("../docs/audit/MUSE-CONV-R27-INTEGRATION-70.md", import.meta.url),
    "utf8",
  );
  // 矛盾する旧内訳が残っていない。
  assert.ok(!doc.includes("修正17＋検証2＋フィニッシャー2"), "CP21 の旧内訳が残存");
  assert.ok(!doc.includes("修正17＋検証2＋統合調整1"), "§1 の旧内訳が残存");
  // 一意な構成（CP1 の17＋ij-c＋フィニッシャー2＝20）が2箇所とも明記される。
  const hits = doc.split("CP1 の17レーン").length - 1;
  assert.ok(hits >= 2, "一意な内訳の記載箇所: " + hits);
  assert.ok(doc.includes("フィニッシャー2（r-finisher／fx-finisher）"));
  assert.ok(doc.includes("統合調整は CP22／CP23 の統合工程として実施し、レーン数には数えない"));
});
