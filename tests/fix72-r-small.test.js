// 修正バッチ72・R／スモールレーン回帰テスト（第28試行監査の是正）
// 対象:
// - R-PMATCH-R29-01／R-MATCHARG-R29-01（同一欠陥・P3）: formatC の
//   mode=list('double') を黙って受理し順序依存の値を返していた
//   （実 R 4.3.3 は平坦化した要素で裁定して停止する）。バッチ70で
//   是正した norm の list 形と同型の残存。
// - R-MATCHARG-R29-02（P3）: prettyNum の単独ハンドラに、バッチ71が
//   formatCHandler 内にだけ入れた長さ規律の検査が届いていなかった
//   （二重管理の不整合）。
// - SMALL-REST-R29-01（P2）: AHK InStr の負 Occurrence が、
//   StartingPos=1 を明示すると常に 0 を返していた（公式仕様とアプリ
//   自身のリファレンス caution は右から左への検索を宣言）。
// 同型探査（「長さ・型の規律を黙って無視する」パターンの横断確認）:
// - paste／paste0 の sep／collapse の list・データフレーム形も同じ
//   黙認が残っていたため併せて是正（実 R は "invalid separator"／
//   "invalid 'collapse' argument"）。
// - replace.zero は実 R が長さ0・NA・長さ>1・list を受理するのに
//   asLogical の厳密規則で虚偽拒否していたため、専用の緩い解決へ
//   切り替えた（prettyNum／formatC 共通）。
// - 実 R も受理する形（format=list、prettyNum の interval 長さ>1、
//   input.d.mark、substr の start/stop 等）は対象外として対照で固定。
// 候補裁定:
// - UC-R-MATCHARG-R29-02: 欠陥化して是正。実 R 4.3.3 実測で
//   typeof(character(0))="character"、typeof(logical(0))="logical"
//   等を確認。根はコンストラクタが型を保持しないことであり、
//   character()／logical()／vector() に型マーカー（.ctype）を残し
//   typeTag が参照することで typeof／mode／class／is.character／
//   is.logical が連動して直る。保持する部分: typeof(NA) は単一 NA
//   センチネルのモデル限界（RG-957／RG-965 と同根）で "logical" の
//   まま、typeof(integer(0)) は値モデルに integer 型が無い既存規約
//   で "double" のまま。
// - SMALL-REST 証跡の InStr("Bcbc", "bc", "Off", 1, -1) の期待値
//   「5」は文字列長4を超え不可能（報告側の誤記）。公式仕様からの
//   正しい期待値は右端の大小無視一致で 3 であり、その値で固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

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

/* ================= R: ハーネス ================= */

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

/* ================= R: formatC mode の list／df 形 ================= */

test("R29-01: formatC の mode=list／data.frame が実 R の裁定で停止する", async () => {
  // 受理集合内の文字列要素は storage.mode の強制失敗文言。
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list('double'), digits=2)`), "'value' must be non-null character string");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list('integer'), digits=2)`), "'value' must be non-null character string");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list('character'), digits=2)`), "'value' must be non-null character string");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=data.frame(a='double'), digits=2)`), "'value' must be non-null character string");
  // 要素が2個以上は長さ>1。
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list('double','integer'), digits=2)`), "the condition has length > 1");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list(c('double','double')), digits=2)`), "the condition has length > 1");
  // 集合外（文字列・数値・論理）は mode の受理集合エラー。
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list('x'), digits=2)`), `'mode' must be "double" ("real"), "integer" or "character"`);
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list(1), digits=2)`), `'mode' must be "double" ("real"), "integer" or "character"`);
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list(TRUE), digits=2)`), `'mode' must be "double" ("real"), "integer" or "character"`);
  // 長さ0 と NA。
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list(), digits=2)`), "argument is of length zero");
  assert.equal(await rMsg(`x <- formatC(1.234, mode=list(NA), digits=2)`), "missing value where TRUE/FALSE needed");
  // 通常形と、実 R も list を受理する format 引数は不変（対照）。
  assert.deepEqual(await rVal(`x <- formatC(1.234, mode='double', digits=2)`), ["1.2"]);
  assert.deepEqual(await rVal(`x <- formatC(1.234, format=list('f'), digits=2)`), ["1.23"]);
});

/* ================= R: prettyNum の長さ・型規律 ================= */

test("R29-02: prettyNum の marks／drop0trailing の長さ・型規律が実 R と一致する", async () => {
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=c(',','.'))`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=c(',','.',','))`), "'length = 3' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, small.mark=c(' ',' '))`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=c(',', NA))`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, decimal.mark=c('.',','))`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, decimal.mark=character(0))`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=character(0))`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, small.mark=character(0))`), "missing value where TRUE/FALSE needed");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=list(','))`), "non-character argument");
  assert.equal(await rMsg(`x <- prettyNum(12345.6, decimal.mark=list('.'))`), "invalid 'decimal.mark' argument");
  assert.equal(await rMsg(`x <- prettyNum(1.200, drop0trailing=c(TRUE,FALSE))`), "'length = 2' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(1.200, drop0trailing=c(TRUE,FALSE,TRUE))`), "'length = 3' in coercion to 'logical(1)'");
  assert.equal(await rMsg(`x <- prettyNum(1.200, drop0trailing=logical(0))`), "missing value where TRUE/FALSE needed");
  // formatC 側（バッチ71）と文言が一致することの相互確認。
  assert.equal(await rMsg(`x <- formatC(12345.6, big.mark=c(',','.'), digits=2)`), "'length = 2' in coercion to 'logical(1)'");
});

test("R29-02対照: prettyNum で実 R も受理する形は壊さない", async () => {
  assert.deepEqual(await rVal(`x <- prettyNum(12345.6, big.mark=',')`), ["12,345.6"]);
  assert.deepEqual(await rVal(`x <- prettyNum(12345.6)`), ["12345.6"]);
  // interval の長さ>1 は警告つきで先頭使用（対象外）。
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=',', big.interval=c(3,4))`), null);
  // preserve.width の長さ2は従来どおり match.arg の文言で停止（実 R 一致）。
  assert.equal(await rMsg(`x <- prettyNum(12345.6, big.mark=',', preserve.width=c('common','none'))`), "'arg' must be of length 1");
  // replace.zero は長さ0・NA・長さ>1・list を実 R も受理する。
  assert.equal(await rMsg(`x <- prettyNum(0, replace.zero=logical(0))`), null);
  assert.equal(await rMsg(`x <- prettyNum(0, replace.zero=NA)`), null);
  assert.equal(await rMsg(`x <- prettyNum(0, replace.zero=c(TRUE,FALSE))`), null);
  assert.equal(await rMsg(`x <- prettyNum(0, replace.zero=list(TRUE))`), null);
  assert.equal(await rMsg(`x <- formatC(0, big.mark=',', replace.zero=logical(0), digits=2)`), null);
});

/* ================= R: paste の sep／collapse（同型探査） ================= */

test("R29同型: paste の sep／collapse の list・df 形が実 R の文言で停止する", async () => {
  assert.equal(await rMsg(`x <- paste('a', 'b', sep=list('-'))`), "invalid separator");
  assert.equal(await rMsg(`x <- paste('a', 'b', sep=data.frame(a='-'))`), "invalid separator");
  assert.equal(await rMsg(`x <- paste('a', 'b', collapse=list('-'))`), "invalid 'collapse' argument");
  assert.equal(await rMsg(`x <- paste0('a', 'b', collapse=list('-'))`), "invalid 'collapse' argument");
  // 対照: 通常形と、本体（...）側の list は従来どおり受理する。
  assert.deepEqual(await rVal(`x <- paste('a', 'b', sep='-')`), ["a-b"]);
  assert.deepEqual(await rVal(`x <- paste(list('a'), 'x')`), ["a x"]);
  assert.deepEqual(await rVal(`x <- paste(c('a', 'b'), collapse='-')`), ["a-b"]);
});

/* ================= R: typeof 空ベクトル（候補の欠陥化） ================= */

test("UC-R-MATCHARG-R29-02: typeof／mode／class が空ベクトルの型を保持する", async () => {
  assert.equal(await rVal(`x <- typeof(character(0))`), "character");
  assert.equal(await rVal(`x <- typeof(logical(0))`), "logical");
  assert.equal(await rVal(`x <- typeof(vector('character', 0))`), "character");
  assert.equal(await rVal(`x <- typeof(vector('logical', 0))`), "logical");
  assert.equal(await rVal(`x <- mode(character(0))`), "character");
  assert.equal(await rVal(`x <- mode(logical(0))`), "logical");
  assert.equal(await rVal(`x <- class(character(0))`), "character");
  assert.equal(await rVal(`x <- class(logical(0))`), "logical");
  assert.equal(await rVal(`x <- is.character(character(0))`), true);
  assert.equal(await rVal(`x <- is.logical(logical(0))`), true);
  assert.equal(await rVal(`x <- is.numeric(character(0))`), false);
  // 非空・他型は不変。
  assert.equal(await rVal(`x <- typeof(character(3))`), "character");
  assert.equal(await rVal(`x <- typeof(logical(2))`), "logical");
  assert.equal(await rVal(`x <- typeof(numeric(0))`), "double");
  assert.equal(await rVal(`x <- typeof(vector('numeric', 0))`), "double");
});

test("UC-R-MATCHARG-R29-02保持ピン: モデル限界の2形は従来どおり", async () => {
  // 単一 NA センチネルへの写像（RG-957／RG-965 と同根の記録済み限界）。
  assert.equal(await rVal(`x <- typeof(NA)`), "logical");
  // 値モデルに integer 型は無い既存規約。
  assert.equal(await rVal(`x <- typeof(integer(0))`), "double");
});

/* ================= AHK: InStr 負 Occurrence ================= */

const ahk = await ready("autohotkey");
const runAhk = (code) =>
  ahk.simulate(code, structuredClone({ ...ahk.model.defaults, event: null }));
const ahkErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
async function ahkVal(code, name = "x") {
  const r = await runAhk(code);
  assert.equal(ahkErr(r), null, code + " -> " + JSON.stringify(ahkErr(r)));
  return r.paths[0].vars[name];
}

test("SMALL-REST-R29-01: InStr の負 Occurrence は StartingPos=1 明示でも右から検索する", async () => {
  // 証跡の期待値（公式仕様: 負の Occurrence は常に右から左へ検索）。
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On", 1, -1)`), 5);
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On", 1, -2)`), 2);
  assert.equal(await ahkVal(`x := InStr("aXbc", "bc", "On", 1, -1)`), 3);
  // 証跡の "Bcbc" 形: 期待値「5」は文字列長4を超え不可能（誤記）。
  // 正しい期待値は右端の大小無視一致で 3。
  assert.equal(await ahkVal(`x := InStr("Bcbc", "bc", "Off", 1, -1)`), 3);
  // 省略形（従来から正しい）は不変。
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On",, -1)`), 5);
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On",, -2)`), 2);
});

test("SMALL-REST-R29-01境界: StartingPos>=2／負の StartingPos／正 Occurrence は従来どおり", async () => {
  // 公式例: StartingPos=2 の右検索では候補の末尾が 2 を超えず一致しない。
  assert.equal(await ahkVal(`x := InStr("abc", "bc",, 2, -1)`), 0);
  assert.equal(await ahkVal(`x := InStr("abc", "bc",, 2, 1)`), 2);
  // StartingPos>=2 の bound 意味論は維持する。
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On", 6, -1)`), 5);
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On", 5, -1)`), 2);
  // 負の StartingPos の bound は維持する。
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On", -1, -1)`), 5);
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On", -2, -1)`), 2);
  // 正の Occurrence（左から）は StartingPos=1 明示でも不変。
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On", 1, 1)`), 2);
  assert.equal(await ahkVal(`x := InStr("abcabc", "bc", "On", 1, 2)`), 5);
  // Occurrence=0 は従来どおり ValueError。
  const r = await runAhk(`x := InStr("abc", "bc", "On", 1, 0)`);
  assert.ok(ahkErr(r), "Occurrence=0 がエラーにならない");
});
