// 修正バッチ95 クラスタA2（文面・表示・データ）の家族テスト。
// 対象: R33-17, R33-26〜37（リファレンス文面、実 R 4.3.3／CPython 3.12.3
// の formals・inspect 実測が正本）、R33-15（JS Date() 呼び出し形）、
// R33-22 JS 表面（非関数呼び出しの原因表示）、R33-23（UI.Vision の
// Target 空表示）、R33-40（擬似言語用語集への再帰・スタック追加）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { referenceAdvanced as rPart1 } from "../js/types/r/reference-advanced-part1.js";
import { referenceAdvanced as rPart2 } from "../js/types/r/reference-advanced-part2.js";
import { referenceAdvanced as rPart4 } from "../js/types/r/reference-advanced-part4.js";
import { referenceAdvanced as rPart7 } from "../js/types/r/reference-advanced-part7.js";
import { referenceAdvanced as pyHmac } from "../js/types/python/reference-advanced-hmac.js";
import { referenceAdvanced as pyBinascii } from "../js/types/python/reference-advanced-binascii.js";
import { templatesAdvanced as jsTemplatesAdvanced } from "../js/types/javascript/templates-advanced.js";

const R_REFS = [...rPart1, ...rPart2, ...rPart4, ...rPart7];
const PY_REFS = [...pyHmac, ...pyBinascii];
const refOf = (typeId, name) =>
  (typeId === "r" ? R_REFS : PY_REFS).find((r) => r.name === name);
const jsRun = async (code) => {
  const d = getDefinition("javascript");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const jsErrors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)]
    .filter(Boolean)
    .map((e) => e.message);
const jsCategories = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)]
    .filter(Boolean)
    .map((e) => e.category);
const jsOutputs = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);

/* ---------- R 文面（R33-17, 26〜35） ---------- */

test("A2-R33-17: unCfillPOSIXlt は正規化しない説明、balancePOSIXlt は不変", () => {
  const u = refOf("r", "unCfillPOSIXlt");
  assert.ok(u, "unCfillPOSIXlt 項目がある");
  assert.match(u.description, /正規化しません/);
  assert.match(u.description, /欠けた要素/);
  const b = refOf("r", "balancePOSIXlt");
  assert.match(b.description, /バランス.*正規化します/);
});

test("A2-R33-26: .conflicts.OK は関数形で提示しない", () => {
  const e = refOf("r", ".conflicts.OK");
  assert.equal(e.syntax, ".conflicts.OK");
  assert.match(e.description, /関数ではなく/);
  assert.ok(!/検索パスへ取り付け/.test(e.description));
  const a = refOf("r", "attach");
  assert.match(a.description, /検索パスへ取り付け/); // attach 側は不変
});

test("A2-R33-27/28: Reduce に simplify 無し、mget に pos 無し", () => {
  assert.ok(!/simplify/.test(refOf("r", "Reduce").syntax));
  const m = refOf("r", "mget");
  assert.match(m.syntax, /envir = as\.environment\(-1L\)/);
  assert.ok(!/, pos = /.test(m.syntax));
});

test("A2-R33-29/30/31: dir/list.files/stopifnot/rcond/.kappa_tri の不存在引数除去", () => {
  assert.ok(!/fixed/.test(refOf("r", "dir").syntax));
  assert.ok(!/fixed/.test(refOf("r", "list.files").syntax));
  assert.ok(!/domain/.test(refOf("r", "stopifnot").syntax));
  assert.ok(!/uplo/.test(refOf("r", "rcond").syntax));
  assert.ok(!/uplo/.test(refOf("r", ".kappa_tri").syntax));
  // 正当な他項目は壊していない（gettext の domain、stop の domain は実在）
  assert.match(refOf("r", "gettext").syntax, /domain = NULL/);
  assert.match(refOf("r", "stop").syntax, /domain = NULL/);
});

test("A2-R33-32/33: xtabs に na.rm 無し、memCompress 系に zstd の版注記", () => {
  assert.ok(!/na\.rm/.test(refOf("r", "xtabs").syntax));
  assert.match(refOf("r", "xtabs").syntax, /na\.action/);
  for (const n of ["memCompress", "memDecompress"]) {
    const e = refOf("r", n);
    assert.ok(!/zstd/.test(e.syntax), n + " syntax");
    assert.match(e.caution, /zstd は含まれません/);
  }
});

test("A2-R33-34/35: provideDimnames と plot.stepfun の既定是正", () => {
  const p = refOf("r", "provideDimnames");
  assert.match(p.syntax, /base = list\(LETTERS\)/);
  assert.match(p.caution, /use\.names のみが R 4\.4 以降/);
  assert.match(refOf("r", "plot.stepfun").syntax, /do\.points = \(n < 1000\)/);
});

/* ---------- Python 文面（R33-36/37） ---------- */

test("A2-R33-36/37: hmac.new の digestmod='' と crc32 の第2引数 crc", () => {
  assert.match(refOf("python", "hmac.new").syntax, /digestmod=''/);
  assert.match(refOf("python", "hmac.HMAC").syntax, /digestmod=''/);
  const c = refOf("python", "binascii.crc32");
  assert.match(c.syntax, /crc32\(data, crc=0\)/);
  assert.ok(!/value/.test(c.syntax));
});

/* ---------- JS Date（R33-15） ---------- */

test("A2-R33-15a: Date() 呼び出し形は実行時に決まる文字列", async () => {
  const r = await jsRun("let d = Date(0);");
  assert.deepEqual(jsErrors(r), []);
  const v = r.paths[0].vars.d;
  assert.equal(v.kind, "unknown");
  assert.equal(v.valueType, "string");
  const r2 = await jsRun("console.log(typeof Date());");
  assert.deepEqual(jsOutputs(r2), ["string"]);
  const r3 = await jsRun("console.log(typeof Date(2020, 0, 1));");
  assert.deepEqual(jsOutputs(r3), ["string"]);
});

test("A2-R33-15a: Date() 結果への Date メソッド呼び出しは TypeError で原因表示", async () => {
  const r = await jsRun("let d = Date(Date.UTC(2026, 10, 17)); console.log(d.getUTCFullYear());");
  assert.equal(jsErrors(r).length, 1);
  assert.match(jsErrors(r)[0], /d\.getUTCFullYear は関数ではありません/);
  assert.equal(jsCategories(r)[0], "TypeError");
});

test("A2-R33-15b: Date.UTC／Date.parse の数値経路は確定値を返す", async () => {
  const r = await jsRun(
    "console.log(Date.UTC(2026, 10, 17, 9, 30, 0), Date.parse('2026-11-17T09:30:00Z'));",
  );
  assert.deepEqual(jsErrors(r), []);
  assert.deepEqual(jsOutputs(r), ["1794907800000 1794907800000"]);
});

test("A2-R33-15b: テンプレート js-adv-date は数値経路で完走する", async () => {
  const tpl = jsTemplatesAdvanced.find((t) => t.id === "js-adv-date");
  assert.ok(tpl, "js-adv-date がある");
  assert.ok(!/Date\(Date\.UTC/.test(tpl.code));
  const r = await jsRun(tpl.code);
  assert.deepEqual(jsErrors(r), []);
  assert.deepEqual(jsOutputs(r), ["1794907800000", "true", "86400000"]);
});

test("A2-R33-15c: new Date は従来どおり正直に停止する", async () => {
  const r = await jsRun("let d = new Date(0);");
  assert.equal(jsErrors(r).length, 1);
  assert.match(jsErrors(r)[0], /new 演算子/);
});

/* ---------- JS 非関数呼び出し（R33-22 JS 表面） ---------- */

test("A2-R33-22: 定義済み非関数変数の呼び出しは原因を表示する", async () => {
  const r = await jsRun("let x = 1; x();");
  assert.equal(jsErrors(r).length, 1);
  assert.match(jsErrors(r)[0], /x は関数ではありません（数値は呼び出せません）/);
  assert.equal(jsCategories(r)[0], "TypeError");
  const r2 = await jsRun("let s = 'a'; s();");
  assert.match(jsErrors(r2)[0], /s は関数ではありません（文字列は呼び出せません）/);
});

test("A2-R33-22: 未知の関数名は従来の未対応文言のまま", async () => {
  const r = await jsRun("nosuchfn(1);");
  assert.match(jsErrors(r)[0], /このJavaScript関数は説明に対応していません：nosuchfn/);
});

test("A2-R33-22: 型確定の未確定プリミティブの呼び出しも原因を表示する", async () => {
  const r = await jsRun("let n = Date.now(); n();");
  assert.match(jsErrors(r)[0], /n は関数ではありません（数値は呼び出せません）/);
});

/* ---------- UI.Vision（R33-23） ---------- */

const ui = getDefinition("uivision");
const uvCmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
const uvRun = async (cmds) =>
  ui.simulate(JSON.stringify({ Name: "m", Commands: cmds }), structuredClone(ui.model.defaults));
const uvErr = (r) => r.error?.message ?? r.paths?.[0]?.error?.message;

test("A2-R33-23: Target 空は不足を名指しし、不存在ロケーターは従来文言", async () => {
  const open = uvCmd("open", "https://example.test/form");
  const r1 = await uvRun([open, uvCmd("type", "", "")]);
  assert.match(uvErr(r1), /Targetが必要です/);
  const r2 = await uvRun([open, uvCmd("type", "id=nope", "x")]);
  assert.match(uvErr(r2), /モデルに要素がありません：id=nope/);
  const r3 = await uvRun([open, uvCmd("click", "", "")]);
  assert.match(uvErr(r3), /Targetが必要です/);
});

/* ---------- 擬似言語用語集（R33-40） ---------- */

test("A2-R33-40: 擬似言語用語集に再帰とスタックがある", () => {
  const g = getDefinition("pseudo").glossary;
  const rec = g.find(([w]) => w === "再帰");
  assert.ok(rec, "再帰がある");
  assert.match(rec[1], /終了条件/);
  assert.match(rec[1], /自分自身を呼び出す/);
  const st = g.find(([w]) => w === "スタック");
  assert.ok(st, "スタックがある");
  assert.match(st[1], /push/);
  assert.match(st[1], /pop/);
  assert.match(st[1], /LIFO|後入れ先出し/);
  assert.equal(g.length, 16);
});
