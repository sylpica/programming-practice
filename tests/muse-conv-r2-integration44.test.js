// 統合バッチ44（収束ラウンド第1試行の統合裁定）の回帰テスト。
// (a) F5-PS: PowerShell のメソッド呼び出しは実行段階で裁定する。
//     受け手が $null（未定義変数を含む）なら $null 固有の実行時エラー、
//     それ以外は従来の「未対応：.NETメソッド呼び出し」停止（文面不変）。
//     $?. 連鎖は $null で短絡し、エラーにならない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definition } from "../js/types/powershell/index.js";
import { applyAdvancedEngine } from "../js/types/powershell/advanced-engine.js";

applyAdvancedEngine(definition);

function runErr(code) {
  const r = definition.simulate(code, structuredClone(definition.model.defaults));
  const errs = [r.error, ...r.paths.map((p) => p.error)].filter(Boolean);
  assert.ok(errs.length > 0, code + " は停止するはず");
  return errs.map((e) => e.message).join("\n");
}
function runOut(code) {
  const r = definition.simulate(code, structuredClone(definition.model.defaults));
  const errs = [r.error, ...r.paths.map((p) => p.error)].filter(Boolean);
  assert.deepEqual(errs, [], code + " -> " + JSON.stringify(errs));
  return r.paths.flatMap((p) => p.outputs.map((o) => o.text ?? o));
}

test("44-a: 未定義変数のメソッド呼び出しは $null 固有エラー", () => {
  assert.match(runErr("$v.Add(1)"), /\$null の値に対してメソッドを呼び出すことはできません/);
});

test("44-a: $null 受け手のメソッド呼び出しは $null 固有エラー", () => {
  assert.match(runErr("$v = $null\n$v.Add(1)"), /\$null の値に対してメソッドを呼び出すことはできません/);
});

test("44-a: 定義済み受け手は従来の未対応停止（文面不変）", () => {
  assert.match(runErr("$h = @{}\n$h.Add('b', 2)"), /未対応：\.NETメソッド呼び出し Add/);
  assert.match(runErr('"abc".ToUpper()'), /未対応：\.NETメソッド呼び出し ToUpper/);
  assert.match(runErr("Write-Output 5.ToString()"), /未対応：\.NETメソッド呼び出し ToString/);
});

test("44-a: ?. は $null で短絡し、非 $null では未対応停止", () => {
  assert.deepEqual(runOut("$v = $null\n$x = $v?.Add(1)\nWrite-Output 'reached'"), ["reached"]);
  assert.deepEqual(runOut("$v = $null\n$x = $v?.Foo.Bar(1)\nWrite-Output 'reached2'"), ["reached2"]);
  assert.match(runErr("$h = @{}\n$h?.ToString()"), /未対応：\.NETメソッド呼び出し ToString/);
});

test("44-a: 引数リスト（複数・配列）は構文として受理され $null 裁定に届く", () => {
  assert.match(runErr("$v = $null\n$v.Add(1, 2)"), /\$null の値に対してメソッド/);
  assert.match(runErr("$a = @(1,2)\n$v = $null\n$v.Add($a)"), /\$null の値に対してメソッド/);
});

test("44-a: 兄弟操作の $null 扱いは不変", () => {
  assert.match(runErr("$v = $null\n$v[0]"), /null配列には添字を指定できません/);
  assert.deepEqual(runOut("$v = $null\n$x = $v.Foo\nWrite-Output 'ok'"), ["ok"]);
});

// ---------------------------------------------------------------------
// (b) F11(b) サブ経路：未編集タブの種類切替保存による巻き戻しの防止。
// save() の合成（mergeActivePrevious → fileDraft → mergeDraftsForSave →
// adoptStoredCurrentSlot）を純関数のまま再現して評価する。
import fs from "node:fs";

const appSource = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
function extractFunctions(source, names) {
  const chunks = [];
  for (const name of names) {
    const start = source.indexOf("function " + name + "(");
    assert.ok(start >= 0, name + " not found in js/app.js");
    let depth = 0,
      state = "code";
    let j = source.indexOf("{", start);
    for (; j < source.length; j++) {
      const c = source[j],
        next = source[j + 1];
      if (state === "code") {
        if (c === "'") state = "single";
        else if (c === '"') state = "double";
        else if (c === "`") state = "template";
        else if (c === "/" && next === "/") {
          state = "line";
          j++;
        } else if (c === "/" && next === "*") {
          state = "block";
          j++;
        } else if (c === "{") depth++;
        else if (c === "}") {
          depth--;
          if (depth === 0) {
            j++;
            break;
          }
        }
      } else if (state === "single") {
        if (c === "\\") j++;
        else if (c === "'") state = "code";
      } else if (state === "double") {
        if (c === "\\") j++;
        else if (c === '"') state = "code";
      } else if (state === "template") {
        if (c === "\\") j++;
        else if (c === "`") state = "code";
      } else if (state === "line") {
        if (c === "\n") state = "code";
      } else if (state === "block") {
        if (c === "*" && next === "/") {
          state = "code";
          j++;
        }
      }
    }
    chunks.push(source.slice(start, j));
  }
  return chunks.join("\n");
}
const { mergeActivePrevious, fileDraft, mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts } =
  new Function(
    extractFunctions(appSource, [
      "mergeActivePrevious",
      "fileDraft",
      "mergeDraftsForSave",
      "adoptStoredCurrentSlot",
      "detectDraftConflicts",
    ]) +
      "\nreturn { mergeActivePrevious, fileDraft, mergeDraftsForSave, adoptStoredCurrentSlot, detectDraftConflicts };",
  )();

const snap = (code, extra = {}) => ({
  code,
  templateId: "",
  auto: false,
  sort: "len",
  pathId: null,
  model: { v: 1 },
  modelText: '{"v":1}',
  draftOrigin: "",
  ...extra,
});
// タブ2視点の save() 合成。base=タブ2の起動時、stored=タブ1が保存した内容、
// editorCode=タブ2のエディタ内容（復元済み or 編集済み）。
function composeSave({ base, stored, editorCode, draftKey = null, model = { v: 1 }, modelText = '{"v":1}' }) {
  const id = "vba";
  const previous = structuredClone(base[id]);
  const mergedBase = mergeActivePrevious(base[id], previous, stored?.[id]);
  const entry = fileDraft(mergedBase, snap(editorCode, { model, modelText }), draftKey);
  let drafts = { ...structuredClone(base), [id]: entry };
  drafts = mergeDraftsForSave(base, drafts, stored, id);
  drafts = adoptStoredCurrentSlot(base, drafts, stored, id, draftKey);
  const conflicts = detectDraftConflicts(base, drafts, stored, id);
  return { drafts, conflicts };
}
const entryWith = (freeCode, extra = {}) => ({
  ...snap(freeCode),
  freeDraft: snap(freeCode),
  ...extra,
});

test("44-b: 未編集タブの種類切替保存は他タブの freeDraft を巻き戻さない", () => {
  const base = { vba: entryWith("既定文") };
  const stored = { vba: entryWith("タブ1の編集") };
  const { drafts, conflicts } = composeSave({ base, stored, editorCode: "既定文" });
  assert.equal(drafts.vba.freeDraft.code, "タブ1の編集");
  assert.equal(drafts.vba.code, "タブ1の編集");
  assert.deepEqual(conflicts, []);
});

test("44-b: 未編集タブの保存は他タブの byTemplate スロットも巻き戻さない", () => {
  const baseEntry = entryWith("自由");
  baseEntry.byTemplate = { tpl1: snap("雛形の既定") };
  const storedEntry = entryWith("自由");
  storedEntry.byTemplate = { tpl1: snap("タブ1の雛形編集") };
  const base = { vba: baseEntry };
  const stored = { vba: storedEntry };
  const { drafts, conflicts } = composeSave({ base, stored, editorCode: "雛形の既定", draftKey: "tpl1" });
  assert.equal(drafts.vba.byTemplate.tpl1.code, "タブ1の雛形編集");
  assert.deepEqual(conflicts, []);
});

test("44-b: 実際に編集したタブの保存は従来どおり自分の版が勝ち、競合通知が残る", () => {
  const base = { vba: entryWith("既定文") };
  const stored = { vba: entryWith("タブ1の編集") };
  const { drafts, conflicts } = composeSave({ base, stored, editorCode: "タブ2の編集" });
  assert.equal(drafts.vba.freeDraft.code, "タブ2の編集");
  assert.ok(conflicts.includes("vba:freeDraft"), JSON.stringify(conflicts));
});

test("44-b: 単一タブ（stored が base と同一）では通常保存と変わらない", () => {
  const base = { vba: entryWith("既定文") };
  const stored = structuredClone(base);
  const { drafts, conflicts } = composeSave({ base, stored, editorCode: "自分の編集" });
  assert.equal(drafts.vba.freeDraft.code, "自分の編集");
  assert.deepEqual(conflicts, []);
});

test("44-b: 未編集タブでも他タブのモデル変更は採用される", () => {
  const base = { vba: entryWith("既定文") };
  const storedEntry = entryWith("既定文", { model: { v: 2 }, modelText: '{"v":2}' });
  storedEntry.freeDraft = snap("既定文", { model: { v: 2 }, modelText: '{"v":2}' });
  const stored = { vba: storedEntry };
  const { drafts } = composeSave({ base, stored, editorCode: "既定文" });
  assert.deepEqual(drafts.vba.model, { v: 2 });
  assert.equal(drafts.vba.modelText, '{"v":2}');
});

test("44-b: stored が読めない場合は従来どおり自分の内容を保存する", () => {
  const base = { vba: entryWith("既定文") };
  const id = "vba";
  const mergedBase = mergeActivePrevious(base[id], structuredClone(base[id]), null);
  const entry = fileDraft(mergedBase, snap("既定文"), null);
  let drafts = { ...structuredClone(base), [id]: entry };
  drafts = mergeDraftsForSave(base, drafts, null, id);
  drafts = adoptStoredCurrentSlot(base, drafts, null, id, null);
  assert.equal(drafts.vba.freeDraft.code, "既定文");
});

// ---------------------------------------------------------------------
// (c) CATALOG の Python 所見への統合裁定。
// (i) binascii 架空14件の未対応化＋名指し停止、実在関数の 3.12.3
//     シグネチャへの締め付け。(ii) mimetypes.guess_file_type の名指し
//     停止。(iii) RG-705 再発候補は名指し停止（代表点）。
// (vi) decimal／html.parser 例文の import 補完（実演可能化）。
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog, itemStatus } from "../js/core/catalog.js";

const pyd = getDefinition("python");
const pyLoaded = await loadAdvanced(pyd);
const pyMerged = mergeCatalog(
  { reference: pyd.reference, templates: pyd.templates, glossary: pyd.glossary || [] },
  pyLoaded,
);
pyd.__catalogReference = pyMerged.reference;
{
  const em = pyLoaded.engineModule;
  if (em && typeof em.applyAdvancedEngine === "function") {
    const hooked = em.applyAdvancedEngine(pyd, pyMerged);
    if (hooked && hooked !== pyd && hooked.simulate) pyd.simulate = hooked.simulate;
  }
}
async function pyErr(code) {
  const r = await pyd.simulate(code, structuredClone(pyd.model.defaults));
  const errs = [];
  for (const p of r.paths || []) {
    if (p.error) errs.push(p.error.message || "");
    for (const t of p.trace || []) if (t.kind === "error") errs.push(t.text || "");
  }
  return errs.join("\n");
}
async function pyOut(code) {
  const r = await pyd.simulate(code, structuredClone(pyd.model.defaults));
  const errs = [];
  const outs = [];
  for (const p of r.paths || []) {
    if (p.error) errs.push(p.error.message || "");
    for (const t of p.trace || []) if (t.kind === "error") errs.push(t.text || "");
    for (const o of p.outputs || []) outs.push(o.text);
  }
  assert.deepEqual(errs, [], code + " -> " + errs.join(" / "));
  return outs;
}
const pyItem = (name) => pyMerged.reference.find((x) => x.name === name);

test("44-c(i): binascii 架空14件は未対応（不在理由つき）", () => {
  const fictional = [
    "binascii.ASCII85_ALPHABET", "binascii.BASE32HEX_ALPHABET", "binascii.BASE32_ALPHABET",
    "binascii.BASE64_ALPHABET", "binascii.BASE85_ALPHABET", "binascii.CRYPT_ALPHABET",
    "binascii.URLSAFE_BASE64_ALPHABET", "binascii.Z85_ALPHABET",
    "binascii.a2b_ascii85", "binascii.a2b_base32", "binascii.a2b_base85",
    "binascii.b2a_ascii85", "binascii.b2a_base32", "binascii.b2a_base85",
  ];
  for (const n of fictional) {
    assert.equal(itemStatus(pyItem(n)), "unsupported", n);
    assert.match(pyItem(n).caution || "", /CPython 3\.12\.3 には存在しないため/, n);
  }
  // 実在14件は対応のまま
  for (const n of ["binascii.Error", "binascii.Incomplete", "binascii.a2b_base64", "binascii.a2b_hex",
    "binascii.a2b_qp", "binascii.a2b_uu", "binascii.b2a_base64", "binascii.b2a_hex", "binascii.b2a_qp",
    "binascii.b2a_uu", "binascii.crc32", "binascii.crc_hqx", "binascii.hexlify", "binascii.unhexlify"])
    assert.equal(itemStatus(pyItem(n)), "supported", n);
});

test("44-c(i): binascii 架空関数は名指し停止し、実在関数は 3.12.3 のシグネチャどおり", async () => {
  assert.match(await pyErr("import binascii\nbinascii.a2b_base32(b'MZXW6===')"), /未対応：binascii\.a2b_base32/);
  assert.match(await pyErr("import binascii\nbinascii.b2a_base85(b'hi')"), /未対応：binascii\.b2a_base85/);
  assert.deepEqual(await pyOut("import binascii\nprint(binascii.b2a_base64(b'abc'))"), ["b'YWJj\\n'"]);
  assert.match(await pyErr("import binascii\nbinascii.a2b_base64(b'aGVsbG8=', padded=True)"), /unexpected keyword argument 'padded'/);
  assert.match(await pyErr("import binascii\nbinascii.a2b_hex(b'ab', ignorechars=b' ')"), /unexpected keyword argument 'ignorechars'/);
  // b2a_base64 の虚偽 caution（bytes リテラル未確定）は除去済み
  assert.equal(pyItem("binascii.b2a_base64").caution || "", "");
});

test("44-c(ii): mimetypes.guess_file_type は名指し停止", async () => {
  assert.equal(itemStatus(pyItem("mimetypes.guess_file_type")), "unsupported");
  assert.match(await pyErr("import mimetypes\nmimetypes.guess_file_type('a.txt')"), /未対応：mimetypes\.guess_file_type/);
  // inited／knownfiles の caution は guess_file_type の不在を持ち込まない
  assert.doesNotMatch(pyItem("mimetypes.inited").caution || "", /guess_file_type/);
  assert.doesNotMatch(pyItem("mimetypes.knownfiles").caution || "", /guess_file_type/);
});

test("44-c(iii): RG-705 再発候補の裁定 — 具体値を返していた休眠実装は名指し停止", async () => {
  assert.match(await pyErr("import decimal\ndecimal.Decimal.from_number(5)"), /未対応：decimal\.Decimal\.from_number/);
  assert.match(await pyErr("import logging\nlogging.getHandlerNames()"), /未対応：logging\.getHandlerNames/);
  assert.match(await pyErr("import logging\nlogging.getLogger('x').getChildren()"), /未対応：logging\.Logger\.getChildren/);
  assert.match(await pyErr("import doctest\ndoctest.register_optionflag('X')"), /未対応：doctest\.register_optionflag/);
  assert.match(await pyErr("import doctest\ndoctest.set_unittest_reportflags(0)"), /未対応：doctest\.set_unittest_reportflags/);
  assert.match(await pyErr("import pdb\npdb.get_default_backend()"), /未対応：pdb\.get_default_backend/);
  assert.match(await pyErr("import unittest\nunittest.setUpModule()"), /未対応：unittest\.setUpModule/);
  assert.match(await pyErr("import codecs\ncodecs.StreamReader(None)"), /未対応：codecs\.StreamReader/);
});

test("44-c(iii): プレースホルダ族（diag＋未確定値）は従来どおり完走する", async () => {
  // 未対応項目のうち、実装が「未検証の注記＋未確定値」のプレースホルダで
  // ある族は、具体値を返さないため RG-705 の対象ではなく、バッチ7／X1
  // 以来の固定済み意味論（G5／G6／G8／G9／R5-6 のピン）を維持する。
  for (const code of [
    "import inspect\nprint(inspect.currentframe())",
    "import inspect\nprint(inspect.signature(len))",
    "import typing\nprint(typing.get_type_hints(len))",
    "import traceback\nprint(traceback.print_exc())",
    "import codeop\nprint(codeop.compile_command('1 +'))",
    "import warnings\nwarnings.warn('x')",
    "import functools\ndef f():\n    pass\nprint(functools.wraps(f))",
    "import zoneinfo\nprint(zoneinfo.ZoneInfo('Asia/Tokyo'))",
  ]) {
    const r = await pyd.simulate(code, structuredClone(pyd.model.defaults));
    const errs = [];
    for (const p of r.paths || []) {
      if (p.error) errs.push(p.error.message || "");
      for (const t of p.trace || []) if (t.kind === "error") errs.push(t.text || "");
    }
    assert.deepEqual(errs, [], code + " -> " + errs.join(" / "));
  }
});

test("44-c(vi): decimal 例文は import 補完で実演できる", async () => {
  assert.deepEqual(await pyOut(pyItem("decimal.Decimal").example), ["3.14 10 0.1000000000000000055511151231257827021181583404541015625"]);
  assert.deepEqual(await pyOut(pyItem("decimal.Decimal.quantize").example), ["1.414"]);
  assert.deepEqual(await pyOut(pyItem("decimal.getcontext").example), ["28"]);
});

test("44-c(vi): html.parser 例文は import 補完で実演できる", async () => {
  const out = await pyOut(pyItem("html.parser.HTMLParser").example);
  assert.equal(out.length, 1);
});

// ---------------------------------------------------------------------
// (e) C# 文言是正：Double.Parse 2引数形と Math.* の decimal
//     オーバーロードは、虚偽原因（引数個数／「引数は数値です」）でなく
//     未対応のオーバーロードとして名指し停止する。
const csd = getDefinition("csharp");
const csLoaded = await loadAdvanced(csd);
const csMerged = mergeCatalog(
  { reference: csd.reference, templates: csd.templates, glossary: csd.glossary || [] },
  csLoaded,
);
csd.__catalogReference = csMerged.reference;
{
  const em = csLoaded.engineModule;
  if (em && typeof em.applyAdvancedEngine === "function") {
    const hooked = em.applyAdvancedEngine(csd, csMerged);
    if (hooked && hooked !== csd && hooked.simulate) csd.simulate = hooked.simulate;
  }
}
const csWrap = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;
async function csErr(body) {
  const r = await csd.simulate(csWrap(body), structuredClone(csd.model.defaults));
  return [r.error, ...(r.paths || []).map((p) => p.error)]
    .filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`))
    .join("\n");
}
async function csOut(body) {
  const r = await csd.simulate(csWrap(body), structuredClone(csd.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
  assert.deepEqual(errs, [], body);
  return (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
}

test("44-e: Double.Parse の2引数形は未対応オーバーロードとして名指す", async () => {
  assert.match(await csErr('Console.WriteLine(Double.Parse("1.5", null));'), /未対応:Double\.Parse のこのオーバーロード/);
  assert.deepEqual(await csOut('Console.WriteLine(Double.Parse("1234.5"));'), ["1234.5"]);
});

test("44-e: Math.Round／Floor／Abs の decimal は未対応オーバーロードとして名指す", async () => {
  assert.match(await csErr("decimal d = 1.5m;\nConsole.WriteLine(Math.Round(d));"), /未対応:Math\.Round の decimal オーバーロード/);
  assert.match(await csErr("Console.WriteLine(Math.Round(1.5m));"), /未対応:Math\.Round の decimal オーバーロード/);
  assert.match(await csErr("decimal d = 1.5m;\nConsole.WriteLine(Math.Floor(d));"), /未対応:Math\.Floor の decimal オーバーロード/);
  assert.match(await csErr("decimal d = -1.5m;\nConsole.WriteLine(Math.Abs(d));"), /未対応:Math\.Abs の decimal オーバーロード/);
  // double／int の従来形は不変
  assert.deepEqual(await csOut("Console.WriteLine(Math.Round(1.5));"), ["2"]);
  assert.deepEqual(await csOut("Console.WriteLine(Math.Abs(-3));"), ["3"]);
  assert.deepEqual(await csOut("Console.WriteLine(Math.Floor(1.7));"), ["1"]);
});

// ---------------------------------------------------------------------
// (f) R 整数風列名の順序：列ストア（通常の JS オブジェクト）の表現変更は
//     エンジン全体に波及するため実施せず、モデルの限界として cbind 系の
//     caution に開示する。名前→値の対応（列名参照）は実 R と一致する
//     ことを固定する。
const rd = getDefinition("r");
const rLoaded = await loadAdvanced(rd);
const rMerged = mergeCatalog(
  { reference: rd.reference, templates: rd.templates, glossary: rd.glossary || [] },
  rLoaded,
);
rd.__catalogReference = rMerged.reference;
{
  const em = rLoaded.engineModule;
  if (em && typeof em.applyAdvancedEngine === "function") {
    const hooked = em.applyAdvancedEngine(rd, rMerged);
    if (hooked && hooked !== rd && hooked.simulate) rd.simulate = hooked.simulate;
  }
}
async function rOut(src) {
  const r = await rd.simulate(src, structuredClone(rd.model.defaults));
  const p = r.paths[0];
  assert.ok(!p.error, src + " -> " + (p.error || {}).message);
  return (p.outputs || []).map((o) => o.text);
}

test("44-f: cbind 系に整数風列名の順序限界が開示されている", () => {
  for (const n of ["cbind", "cbind.data.frame"]) {
    const it = rMerged.reference.find((x) => x.name === n);
    assert.match(it.caution || "", /整数風の列名/, n);
    assert.match(it.caution || "", /位置参照が実 R と異なることがあります/, n);
  }
});

test("44-f: 整数風列名でも列名による参照は実 R と一致する", async () => {
  const outs = await rOut('m <- matrix(1:4, nrow=2)\ndf <- cbind(data.frame(x=1:2), m)\nprint(df$"1")\nprint(df$"2")\nprint(df$x)');
  assert.deepEqual(outs, ["c(1, 2)", "c(3, 4)", "c(1, 2)"]);
});
