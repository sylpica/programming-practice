/* 収束判定ラウンド第9試行 XDATA レーン（XD9-01〜XD9-11）の修正バッチ53回帰テスト。
*
* いずれも監査報告書の再現手順を実エンジンで実行し、一次情報
* （実 CPython 3.12.3／実 GCC 13.3／ECMA-262／Microsoft Learn）と
* 突き合わせて裁定した。ステータス変更は XD9-01 の2件のみ
* （python:configparser の 3.13/3.14 追加例外を supported→unsupported）。
* XD9-11 は内部監査ジャーゴンの除去（事実主張は不変）。
*/
import { test} from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync} from 'node:fs';
import { fileURLToPath} from 'node:url';
import { dirname, join} from 'node:path';
import { definitions, advancedOnlyDefinitions, getDefinition} from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced} from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus, itemStatus} from '../js/core/catalog.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
async function activate(kind) {
const def = getDefinition(kind);
const loaded = await loadAdvanced(def);
const merged = mergeCatalog(def, loaded);
if (loaded.engineModule && typeof loaded.engineModule.applyAdvancedEngine === 'function') {
loaded.engineModule.applyAdvancedEngine(def, merged);
}
return { def, merged};
}
async function run(def, code) {
const r = await def.simulate(code, structuredClone(def.model.defaults));
const p = r.paths && r.paths[0];
if (!p) return { out: '', error: r.error? String(r.error.message || r.error): ''};
return { out: (p.outputs || []).map((o) => o.text).join('\n'), error: p.error? p.error.message: ''};
}
const itemOf = (merged, name) => merged.reference.find((x) => x.name === name);

test('fix53-xdata XD9-01/02: CPython 3.12.3 に存在しない5項目は宣言と実挙動が一致する', async () => {
const { def: py, merged} = await activate('python');
assert.equal(itemStatus(itemOf(merged, 'configparser.InvalidWriteError')), 'unsupported');
assert.equal(itemStatus(itemOf(merged, 'configparser.UnnamedSectionDisabledError')), 'unsupported');
assert.ok(!itemOf(merged, 'configparser.UnnamedSectionDisabledError').caution.includes('未検証のため'));
for (const [name, code] of [
['configparser.InvalidWriteError', 'import configparser\nprint(configparser.InvalidWriteError)'],
['configparser.UnnamedSectionDisabledError', 'import configparser\nprint(configparser.UnnamedSectionDisabledError)'],
]) {
assert.equal(itemStatus(itemOf(merged, name)), 'unsupported', name);
const r = await run(py, code);
assert.match(r.error, /AttributeError/, `${name} は実 CPython 3.12.3 と同じく AttributeError`);
}
// バッチ53統合再裁定：decimal.IEEEContext と types.LazyImportType は
// カタログに項目がある「3.12.3 に存在しない名前」であり、PYREF-B B9-13 と
// CATALOG CAT-R10-03/04 が独立に名指し未対応停止へ収束したため、そちらを
// 正とする（項目の無い幻の名前は上記 configparser 対どおり AttributeError）。
for (const [name, code] of [
['decimal.IEEEContext', 'import decimal\nprint(decimal.IEEEContext(64))'],
['types.LazyImportType', "import types\nprint(types.LazyImportType('json'))"],
]) {
assert.equal(itemStatus(itemOf(merged, name)), 'unsupported', name);
const r = await run(py, code);
assert.match(r.error, /未対応/, `${name} は名指し未対応で停止する`);
}
// F-02（python のみ）: XD9-01 の2件が supported→unsupported へ移動
// 修正バッチ58前提更新：新規29件（inspect 13／difflib 4／statistics 3／
// datetime 1／os 6／decimal 1／re 1、全て supported、実 CPython 3.12.3 で
// 例題出力を検証済み）の追加で総数 +29／対応 +29。本テストの「3.12.3 に
// 存在しない項目」（configparser 2件・decimal.IEEEContext・
// types.LazyImportType）は29件と重ならず、宣言と実挙動の一致は不変。
assert.deepEqual(countByStatus(merged.reference), { total: 11170, supported: 4956, unsupported: 6014, unverified: 200}); // バッチ60：inspect 3型14件の裁定新設（総数 +14／対応 +14）。バッチ61：inspect 関数2件（unsupported）の新設（総数 +2／未対応 +2）
});

test('fix53-xdata XD9-03: semantics.support が実挙動と逆転していない', async () => {
const r = getDefinition('r');
assert.ok(!r.semantics.support.includes('高度モードでのみ対応'));
assert.ok(r.semantics.support.includes('ユーザ定義関数（function による定義）は未対応です'));
const ps = getDefinition('powershell');
assert.ok(!ps.semantics.support.includes('ファイル系はエラーで停止します'));
assert.ok(ps.semantics.support.includes('仮想ファイルシステムで動作します'));
const ahk = getDefinition('autohotkey');
assert.ok(!ahk.semantics.support.includes('Try／Catch、Switch'));
assert.ok(!ahk.semantics.support.includes('Loop Files／Parse／Read'));
const { def: rr} = await activate('r');
const fr = await run(rr, 'f <- function(x) { x + 1}\nprint(f(2))');
assert.match(fr.error, /ユーザ関数定義/);
});

test('fix53-xdata XD9-04: caution の能力逆転16項目（代表の実実行）', async () => {
const { def: py, merged} = await activate('python');
assert.equal((await run(py, 'import math\nprint(math.sin(0), math.cos(0), math.log(1), math.gcd(12,18), math.pow(2,3), math.factorial(5), math.trunc(3.7), math.isqrt(10))')).out, '0.0 1.0 0.0 6 8.0 120 3 3');
assert.ok(!itemOf(merged, 'math').caution.includes('未確定値になる'));
assert.equal((await run(py, 'import os\nprint(os.path.join("data", "result.csv"))')).out, 'data/result.csv');
assert.ok(itemOf(merged, 'os').caution.includes('モジュールの読み込みや主な機能は実行できる'));
assert.equal((await run(py, 'import decimal\ndecimal.DefaultContext.prec = 4\nprint(decimal.DefaultContext.prec, decimal.getcontext().prec)')).out, '4 4');
assert.equal((await run(py, 'import uuid\nprint(uuid.UUID(int=0))')).out, '00000000-0000-0000-0000-000000000000');
assert.equal((await run(py, 'import fractions\nf = fractions.Fraction(3, 2)\nprint(format(f, ".2f"))')).out, '1.50');
assert.match((await run(py, 'import hashlib\nprint(hashlib.new("sha256", "abc").hexdigest())')).error, /TypeError/);
assert.ok(itemOf(merged, 'io.open').caution.includes('組み込み open はファイル表面を共有せず、未対応として停止します'));
assert.ok(itemOf(merged, 'hashlib.new').caution.includes('文字列を渡すと TypeError で停止する'));
const { merged: cm} = await activate('cloudformation');
for (const n of ['random', 'json', 'datetime']) {
assert.ok(itemOf(cm, n).caution.includes('CloudFormation の Lambda マクロ内では、このモジュールの読み込みは未対応として停止する'), `cfn ${n}`);
}
assert.ok(itemOf(cm, 'math').caution.includes('基本関数と定数以外は未確定値になる'));
const { def: vba, merged: vm} = await activate('vba');
assert.ok(!itemOf(vm, 'Debug.Print').caution.includes('未対応です'));
assert.ok(!itemOf(vm, 'Date').caution.includes('日付演算は未対応です'));
assert.equal((await run(vba, 'Sub M()\nDebug.Print "A"; "B"\nDebug.Print "A"; Spc(3); "B"\nDebug.Print "A"; Tab(8); "B"\nEnd Sub')).out, 'AB\nA' + ' '.repeat(3) + 'B\nA' + ' '.repeat(6) + 'B');
const { merged: am } = await activate('autohotkey');
assert.ok(itemOf(am, 'A_*（組み込み変数）').caution.includes('A_LoopFieldはLoop Parseの中では使えます'));
const { def: cpp} = await activate('cpp');
assert.equal((await run(cpp, '#include <string>\n#include <iostream>\nint main(){ std::string s = "hello"; std::cout << s.length() << " " << s.substr(1,3); return 0;}')).out, '5 ell');
const { def: rd} = await activate('r');
assert.equal((await run(rd, 'print(cov.wt(matrix(c(1, 2, 3, 2, 4, 5), ncol = 2))$n.obs)')).error, '');
assert.ok(!itemOf((await activate('r')).merged, 'cov.wt').caution.startsWith('未対応'));
});

test('fix53-xdata XD9-05: 事実誤認・コピペ caution 5項目', async () => {
const { merged} = await activate('python');
assert.ok(itemOf(merged, 'random.seed').caution.includes('TypeError で停止します'));
assert.ok(itemOf(merged, 'random.Random.seed').caution.includes('TypeError で停止します'));
const tl = itemOf(merged, 'xml.etree.ElementTree.tostringlist');
assert.equal(itemStatus(tl), 'unverified');
assert.ok(!tl.caution.includes('expat'));
assert.ok(tl.caution.includes('分割粒度'));
const c = getDefinition('c');
const cm = mergeCatalog(c, await loadAdvanced(c));
for (const n of ['tolower', 'toupper']) {
assert.ok(!itemOf(cm, n).caution.includes('分類関数の戻り値'), n);
assert.ok(itemOf(cm, n).caution.includes('変換後の文字コード'), n);
}
});

test('fix53-xdata XD9-06: 未検証／未対応ラベル混同の解消', async () => {
const { merged} = await activate('python');
// unsupported 項目の description に「未検証」が残らない（対象ファイル群）
const bad = merged.reference.filter((r) => itemStatus(r) === 'unsupported'
&& /^(abc|collections|contextlib|copy|enum|types)\./.test(r.name)
&& (r.description || '').includes('未検証'));
assert.deepEqual(bad.map((r) => r.name), []);
// enum unsupported の caution に自己矛盾と __ncls が残らない
const badEnum = merged.reference.filter((r) => r.name.startsWith('enum.')
&& (String(r.caution || '').includes('__ncls') || String(r.caution || '').includes('この項目は未検証')));
assert.deepEqual(badEnum.map((r) => r.name), []);
// dataclasses 6兄弟の caution は未対応
for (const n of ['dataclasses.asdict', 'dataclasses.astuple', 'dataclasses.field', 'dataclasses.fields', 'dataclasses.is_dataclass', 'dataclasses.replace']) {
assert.ok(itemOf(merged, n).caution.includes('ため未対応'), n);
}
// supported 11項目の description に「未検証」が残らない
for (const n of ['abc.ABCMeta', 'dataclasses.InitVar', 'enum.Enum.__format__', 'enum.EnumType', 'enum.property', 'types.AsyncGeneratorType', 'types.CoroutineType', 'types.DynamicClassAttribute', 'types.EllipsisType', 'types.GeneratorType', 'types.NotImplementedType']) {
assert.ok(!(itemOf(merged, n).description || '').includes('未検証'), n);
}
const { merged: pm} = await activate('powershell');
const ss = (pm.glossary || []).find((g) => (g[0] || g.term) === 'SecureString');
assert.ok(ss &&!(ss[1] || ss.definition || '').includes('未検証'));
});

test('fix53-xdata XD9-07: 旧モード言及の残存解消', async () => {
const { merged} = await activate('python');
assert.ok(!itemOf(merged, 'open').description.includes('高度モードでの上書き項目'));
assert.ok(!itemOf(merged, 'open').caution.includes('基礎モード'));
assert.ok(!itemOf(merged, 'string.Formatter.format').caution.includes('基礎モード'));
assert.ok(!itemOf(merged, 'str.format').description.includes('高度モードで対応'));
const pseudo = getDefinition('pseudo');
assert.ok(!pseudo.semantics.description.includes('簡易・高度の区別なく'));
assert.ok(!pseudo.semantics.description.includes('docs/audit/'));
const { merged: im} = await activate('imagej');
const ijT = (im.templates || []).filter((t) => ['ij-adv-1', 'ij-adv-2'].includes(t.id));
for (const t of ijT) assert.ok(!t.intro.includes('高度モード'), t.id);
const { merged: pm} = await activate('powershell');
for (const t of (pm.templates || []).filter((x) => ['ps-adv-json-read', 'ps-adv-path-build'].includes(x.id))) {
assert.ok(!t.intro.includes('高度モード'), t.id);
}
});

test('fix53-xdata XD9-08: 是正した使用例72項目がそのまま実行できる（Python 67＋PS 3）', async () => {
const { def: py, merged} = await activate('python');
const names = ['locale.atof', 'locale.atoi', 'locale.bind_textdomain_codeset', 'locale.bindtextdomain', 'locale.currency', 'locale.dcgettext', 'locale.delocalize', 'locale.dgettext', 'locale.format_string', 'locale.gettext', 'locale.localize', 'locale.nl_langinfo', 'locale.setlocale', 'locale.str', 'locale.strcoll', 'locale.strxfrm', 'locale.textdomain', 'platform.system_alias', 'stat.S_ISDOOR', 'stat.S_ISPORT', 'stat.S_ISWHT', 'sys.intern', 'sysconfig.get_config_var', 'sysconfig.get_path', 'sysconfig.get_preferred_scheme', 'binascii.a2b_uu', 'os.lseek', 'os.pread', 'os.preadv', 'os.pwrite', 'os.pwritev', 'os.readv',
'email.message.EmailMessage.defects', 'email.message.EmailMessage.epilogue', 'email.message.EmailMessage.preamble', 'email.message.Message.defects', 'email.message.Message.epilogue', 'email.message.Message.preamble',
'http.cookiejar.Cookie.comment', 'http.cookiejar.Cookie.comment_url', 'http.cookiejar.Cookie.discard', 'http.cookiejar.Cookie.domain', 'http.cookiejar.Cookie.domain_initial_dot', 'http.cookiejar.Cookie.domain_specified', 'http.cookiejar.Cookie.expires', 'http.cookiejar.Cookie.name', 'http.cookiejar.Cookie.path', 'http.cookiejar.Cookie.port', 'http.cookiejar.Cookie.port_specified', 'http.cookiejar.Cookie.rfc2109', 'http.cookiejar.Cookie.secure', 'http.cookiejar.Cookie.value', 'http.cookiejar.Cookie.version',
'http.cookiejar.CookiePolicy.hide_cookie2', 'http.cookiejar.CookiePolicy.netscape', 'http.cookiejar.CookiePolicy.rfc2965',
'http.cookiejar.DefaultCookiePolicy.rfc2109_as_netscape', 'http.cookiejar.DefaultCookiePolicy.strict_domain', 'http.cookiejar.DefaultCookiePolicy.strict_ns_domain', 'http.cookiejar.DefaultCookiePolicy.strict_ns_set_initial_dollar', 'http.cookiejar.DefaultCookiePolicy.strict_ns_set_path', 'http.cookiejar.DefaultCookiePolicy.strict_ns_unverifiable', 'http.cookiejar.DefaultCookiePolicy.strict_rfc2965_unverifiable',
'mimetypes.MimeTypes.encodings_map', 'mimetypes.MimeTypes.suffix_map', 'mimetypes.MimeTypes.types_map', 'mimetypes.MimeTypes.types_map_inv'];
assert.equal(names.length, 67);
for (const n of names) {
const r = await run(py, itemOf(merged, n).example);
assert.equal(r.error, '', `${n}: ${r.error}`);
}
const { def: ps, merged: pm} = await activate('powershell');
for (const n of ['Out-File', 'Out-String', 'Tee-Object']) {
const r = await run(ps, itemOf(pm, n).example);
assert.equal(r.error, '', `${n}: ${r.error}`);
}
// C++ 2項目: 未対応型 std::size_t の宣言を使わない
const { merged: km} = await activate('cpp');
for (const n of ['std::fread', 'std::fwrite']) {
assert.ok(!itemOf(km, n).example.includes('std::size_t'), n);
}
});

test('fix53-xdata XD9-09: 誤字・構文エラー表記・エスケープ・生 Rd 露出', async () => {
const { merged} = await activate('javascript');
const bad = merged.reference.filter((r) => JSON.stringify(r).includes('アクセサリ記述子') || JSON.stringify(r).includes('.[Symbol.'));
assert.deepEqual(bad.map((r) => r.name), []);
for (const n of ['%TypedArray%.BYTES_PER_ELEMENT', '%TypedArray%.prototype', '%TypedArray%.prototype.BYTES_PER_ELEMENT']) {
assert.ok(itemOf(merged, n), n);
}
// %TypedArray.prototype（閉じ % 欠落）は正名 %TypedArray%.prototype の重複エントリだった。
// バッチ53統合裁定：XDATA は源泉除去としたが、JS レーン（JS-R9-30(a)）が ECMA-262 の
// 内在オブジェクト自体の表記 %TypedArray.prototype% としてフィールドを書き分け、
// 別項目として正当化したため、除去せず区別を正とする（JS 総数は 528 のまま）。
// 修正バッチ185：JavaScript 基礎カタログへグラフ描画関数3件
// （lineChart／scatterChart／barChart）を追加し、JS 総数は 531 へ。
assert.equal(merged.reference.filter((r) => r.name === '%TypedArray%.prototype').length, 1);
assert.equal(merged.reference.filter((r) => r.name === '%TypedArray.prototype%').length, 1);
assert.equal(countByStatus(merged.reference).total, 531);
const engineSrc = readFileSync(join(root, 'js/types/javascript/advanced-engine.js'), 'utf8');
assert.ok(!engineSrc.includes('アクセサリ記述子'));
assert.ok(engineSrc.includes('アクセサー記述子'));
const { merged: pm} = await activate('powerautomatecloud');
assert.ok(itemOf(pm, 'formatDateTime').caution.includes('\\ でエスケープ'));
assert.ok(itemOf(pm, 'parseDateTime').caution.includes('\\ エスケープ'));
const { merged: im} = await activate('imagej');
assert.ok(!itemOf(im, 'IJ.getToolName').caution.includes('\\"'));
assert.ok(itemOf(im, 'IJ.getToolName').caution.includes('「elliptical」'));
const { merged: rm} = await activate('r');
for (const n of ['mle-class', 'nobs,mle-method', 'profile.mle-class', 'summary.mle-class']) {
assert.ok(!itemOf(rm, n).description.includes('list(\\"'), n);
assert.ok(!itemOf(rm, n).description.includes('Maximum Likelihood Estimation'), n);
}
});

test('fix53-xdata XD9-10: UI パネル名と ImageJ テンプレートのレベル語', async () => {
const appSrc = readFileSync(join(root, 'js/app.js'), 'utf8');
assert.ok(appSrc.includes('used: "使用中の項目"'));
assert.ok(!appSrc.includes('使用した関数'));
const { merged: im} = await activate('imagej');
for (const t of (im.templates || []).filter((x) => /^ij-adv-/.test(x.id || ''))) {
assert.ok(!(t.title || '').includes('【高度】'), t.id);
}
});

test('fix53-xdata XD9-11: 利用者向け文面に内部監査ジャーゴンが残らない', async () => {
const jargon = ['拡張フェーズ', '統合バッチ', '修正バッチ', '収束判定ラウンド', '収束ラウンド', 'CONV-', '基盤要請', 'EXP2', '棚卸し', '報告書に記録', '報告書に記載', '報告書に明記', 'プローブを通した'];
const hits = [];
for (const def of [...definitions,...advancedOnlyDefinitions]) {
const merged = mergeCatalog(def, await loadAdvanced(def));
for (const r of merged.reference) {
const t = `${r.description || ''}\n${r.caution || ''}`;
for (const j of jargon) if (t.includes(j)) hits.push(`${def.id}:${r.name}:${j}`);
}
for (const g of (merged.glossary || [])) {
const t = g[1] || g.definition || '';
for (const j of jargon) if (t.includes(j)) hits.push(`${def.id}:glossary:${g[0] || g.term}:${j}`);
}
}
assert.deepEqual(hits, []);
const { merged: pm} = await activate('powerapps');
assert.ok(!(pm.glossary || []).some((g) => (g[0] || g.term) === '未確定（実行時に決まる値）'));
});
