/* 修正バッチ57・XDATA レーンの回帰テスト。
 * 対象: XDATA-R14-01〜04（第13試行 conv-r14）＋拡大走査で新規検出した
 * 同型残存（Python caution の「X1 で実装しました」7項目）。
 *   R14-01: R の description 末尾「（E6で対応化）」28項目＋
 *           「（EXP3-Y1で対応化）」1項目。
 *   R14-02: C の caution「X2 で対応化しました」9項目。
 *   R14-03: Python の description「（R6 で…実装・実走照合済み）」2項目
 *           ＋内部配線名「attrFallback 配線」。
 *   R14-04: Python の caution 末尾「分類を改めた裁定」2項目。
 *   拡大分: Python の caution「X1 で実装しました」7項目
 *           （email.utils 2項目＋urllib.parse bytes 結果クラス 5項目）。
 * バッチ56の是正走査は「是正済み6ファイル＋出現形語彙」限定だったため
 * 別ファイル・別語彙に残った。本テストは対象を全17種類の利用者可視
 * 文面（reference／templates／glossary の全文字列フィールド＋
 * semantics の description／support＋index.html 静的文言）へ広げ、
 * 語彙もフェーズ・ブロック・ラウンド識別子の一般形と工程履歴表現へ
 * 広げて固定する。
 * 非欠陥の裁定（XDATA 報告書 §1）: 工程識別子を伴わない「照合済み」
 * 「実走で確認」等の検証済み表示は利用者向け文面として保持する。
 * 対象言語の正規用語（C23、CS0031 等のエラーコード、C2 セル参照、
 * PBKDF2、S3／S4 クラス、CRC-32、バッチ処理、再試行、プレーン等）と
 * ソースコード内コメントは走査対象外。保持文面（擬似言語 ÷ の
 * 「裁定しています」等）は触らない。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { definitions, advancedOnlyDefinitions } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const byId = {};
for (const d of [...definitions, ...advancedOnlyDefinitions]) byId[d.id] = d;

/* ---------- 拡大語彙（工程識別子・工程履歴・内部工程用語） ---------- */
// [ラベル, 正規表現]。"レーン" は「プレーン」の部分一致を避けるため
// 別扱い（プレーンを除去してから判定する）。
const PATTERNS = [
  ["識別子＋で対応化／実装／追加／是正", /[A-Z]{1,4}\d+(?:-[A-Z]\d+)?\s*で(?:対応化|実装|追加|是正)/],
  ["で対応化", /で対応化/],
  ["ラウンド識別子（R番号＋で）", /\bR\d+\s*で/],
  ["EXP識別子", /EXP\d+(?:-[A-Z]\d+)?/],
  ["RG番号", /RG-\d+/],
  ["CONV-識別子", /CONV-/],
  ["CFAM", /CFAM/],
  ["XD識別子", /XD\d+-\d+/],
  ["改めた裁定", /改めた裁定/],
  ["配線（内部配線名）", /配線/],
  ["attrFallback", /attrFallback/],
  ["derivedUnknown", /derivedUnknown/],
  ["バッチ番号", /バッチ\d+/],
  ["フェーズ番号", /フェーズ\s*\d/],
  ["ブロック識別子", /ブロック\s*[A-Z]\d/],
];
const WORDS = [
  // XD9-11 の13語（RG-867）
  "拡張フェーズ", "統合バッチ", "修正バッチ", "収束判定ラウンド", "収束ラウンド",
  "基盤要請", "棚卸し", "報告書に記録", "報告書に記載", "報告書に明記", "プローブを通した",
  // RG-897（semantics 語彙）・fix56 出現形語彙
  "収束R", "インベントリ", "プローブ", "監査で実", "監査可能性", "是正：",
];

function* stringsOf(obj, seen = new Set()) {
  if (typeof obj === "string") { yield obj; return; }
  if (!obj || typeof obj !== "object" || seen.has(obj)) return;
  seen.add(obj);
  if (Array.isArray(obj)) { for (const v of obj) yield* stringsOf(v, seen); return; }
  for (const v of Object.values(obj)) yield* stringsOf(v, seen);
}

function scanText(text, where, hits) {
  for (const [label, re] of PATTERNS) if (re.test(text)) hits.push(`${where}: ${label}`);
  for (const w of WORDS) if (text.includes(w)) hits.push(`${where}: "${w}"`);
  if (text.replaceAll("プレーン", "").includes("レーン")) hits.push(`${where}: "レーン"`);
}

async function mergedOf(id) {
  const def = byId[id];
  const loaded = await loadAdvanced(def);
  return mergeCatalog(
    { reference: def.reference, templates: def.templates, glossary: def.glossary || [] },
    loaded,
  );
}
async function itemOf(id, name) {
  const merged = await mergedOf(id);
  const item = merged.reference.find((x) => x.name === name);
  assert.ok(item, `${id}:${name} が見つからない`);
  return item;
}

/* ---------- 拡大走査: 全17種類の利用者可視文面 ---------- */

test("fix57 XDATA: 全種類の利用者可視文面に内部工程識別子・工程履歴が残らない", async () => {
  const hits = [];
  for (const def of [...definitions, ...advancedOnlyDefinitions]) {
    const merged = await mergedOf(def.id);
    for (const s of stringsOf(merged.reference)) scanText(s, `${def.id}:reference`, hits);
    for (const s of stringsOf(merged.templates)) scanText(s, `${def.id}:templates`, hits);
    for (const s of stringsOf(merged.glossary)) scanText(s, `${def.id}:glossary`, hits);
    for (const s of stringsOf(def.semantics)) scanText(s, `${def.id}:semantics`, hits);
  }
  assert.deepEqual([...new Set(hits)], []);
});

test("fix57 XDATA: index.html の静的文言に内部工程識別子が残らない", () => {
  const hits = [];
  scanText(readFileSync(join(root, "index.html"), "utf8"), "index.html", hits);
  assert.deepEqual([...new Set(hits)], []);
});

/* ---------- 項目単位の置換文面ピン ---------- */

test("fix57 XDATA-R14-01: R の description から工程識別子括弧書きが除去され、事実主張は残る", async () => {
  const bessel = await itemOf("r", "besselI");
  assert.match(bessel.description, /実 R 4\.3\.3 と照合済みです。$/);
  const naComplex = await itemOf("r", "NA_complex_");
  assert.match(naComplex.description, /型なし NA として解決されます。$/);
  const methods = await itemOf("r", "p.adjust.methods");
  assert.ok(!/E6|EXP/.test(methods.description));
  const flush = await itemOf("r", "flush.console");
  assert.ok(!/E6|EXP/.test(flush.description));
});

test("fix57 XDATA-R14-02: C の caution は「対応しています」と利用者向けに言い換えられている", async () => {
  for (const n of ["vprintf_s", "vfprintf_s", "vsscanf_s"]) {
    const it = await itemOf("c", n);
    assert.match(it.caution, /対応する非 v 版（printf_s 等）は対応しています/, n);
  }
  const sw = await itemOf("c", "swprintf_s");
  assert.match(sw.caution, /狭文字列側の snprintf_s／sprintf_s は対応しています/);
});

test("fix57 XDATA-R14-03: Python mock の description から R6 と内部配線名が除去され、照合済み表示は残る", async () => {
  const attach = await itemOf("python", "unittest.mock.Mock.attach_mock");
  assert.match(attach.description, /実走で照合済み/);
  assert.ok(!/R6|配線/.test(attach.description));
  const sentinel = await itemOf("python", "unittest.mock.sentinel");
  assert.match(sentinel.description, /実走で照合済み/);
  assert.ok(!/R6|attrFallback|配線/.test(sentinel.description));
});

test("fix57 XDATA-R14-04: Python types の caution は理由を残した自然な文面になっている", async () => {
  for (const n of ["types.CapsuleType", "types.FrameLocalsProxyType"]) {
    const it = await itemOf("python", n);
    assert.match(it.caution, /CPython 3\.12\.3 には存在しないため/, n);
    assert.match(it.caution, /実 CPython 3\.12\.3 に存在しないことを確認済みです/, n);
    assert.ok(!/裁定/.test(it.caution), n);
  }
});

test("fix57 XDATA 拡大分: Python caution の「X1 で実装しました」が除去され、内容説明は残る", async () => {
  for (const n of ["email.utils.format_datetime", "email.utils.parsedate_to_datetime"]) {
    const it = await itemOf("python", n);
    assert.match(it.caution, /^日付パーサは email\.utils\.parsedate と同じ簡略版です。$/, n);
  }
  for (const n of ["urllib.parse.ParseResultBytes", "urllib.parse.SplitResultBytes", "urllib.parse.DefragResultBytes", "urllib.parse.quote_from_bytes", "urllib.parse.unquote_to_bytes"]) {
    const it = await itemOf("python", n);
    assert.match(it.caution, /^bytes 版の結果クラスを実装しています。/, n);
    assert.ok(!/X1/.test(it.caution), n);
  }
});

/* ---------- 保持文面の不変 ---------- */

test("fix57 XDATA: 保持文面（擬似言語 ÷ の解釈説明、識別子なし検証済み表示）は変わらない", async () => {
  const div = await itemOf("pseudo", "÷");
  assert.match(div.caution, /裁定しています/);
  const seek = await itemOf("python", "io.SEEK_SET");
  assert.match(seek.caution, /実走で確認しました/);
});
