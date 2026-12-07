/* 修正バッチ54 PY-STDLIB レーン（第10試行 PYENGINE-R11-06/07/14/15/16、
 * PYREFA-R11-01/02/03）の回帰テスト。いずれも実 CPython 3.12.3
 * （/usr/bin/python3）の隔離実走で裏付け、その実態に固定する。
 * - R11-06：DecimalTuple に tuple の count／index がない
 * - R11-07：Fraction 左辺の Decimal NaN／sNaN 順序比較が False（実物は InvalidOperation）
 * - R11-14：make_dataclass で init=False 既定値フィールドの後の非既定値が虚偽 TypeError
 * - R11-15：email.headerregistry.Group の引数なし・None 時の display_name が ''（実物は None）
 * - R11-16：hmac の digestmod 型ディスパッチが逆向き（callable 誤拒否／HASH オブジェクト誤受理）
 * - PYREFA-01：Cookie の位置引数マッピングずれ（rest が rfc2109 に入る）
 * - PYREFA-02：DefaultCookiePolicy.strict_rfc2965_unverifiable の既定値（実物は True）
 * - PYREFA-03：MimeTypes.types_map／types_map_inv の型（実物は (非厳格, 厳格) 2辞書の tuple）
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

/* ---------------- R11-06：DecimalTuple.count／index ---------------- */

test('R11-06: DecimalTuple.count/index が tuple として働く', async () => {
  const r = await runApp("from decimal import Decimal\nt = Decimal('1.5').as_tuple()\nprint(t.count(0), t.index((1, 5)), t.count((1, 5)), t.count(9))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, '1 1 1 0');
});

test('R11-06: DecimalTuple.index の start/stop と不在 ValueError', async () => {
  const r = await runApp("from decimal import Decimal\nt = Decimal('1.5').as_tuple()\nprint(t.index(0, -3), t.index((1, 5), 0, 3))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, '0 1');
  const r2 = await runApp("from decimal import Decimal\nprint(Decimal('1.5').as_tuple().index(9))");
  assert.equal(r2.exc, 'ValueError', r2.raw);
});

/* ---------------- R11-07：Fraction × Decimal NaN 順序比較 ---------------- */

test('R11-07: Fraction < Decimal(NaN) は InvalidOperation', async () => {
  const r = await runApp("from fractions import Fraction\nfrom decimal import Decimal\nprint(Fraction(1, 2) < Decimal('NaN'))");
  assert.equal(r.exc, 'InvalidOperation', r.raw);
});

test('R11-07: Fraction <= Decimal(sNaN)／>= Decimal(sNaN) も InvalidOperation', async () => {
  const r = await runApp("from fractions import Fraction\nfrom decimal import Decimal\nprint(Fraction(1, 2) <= Decimal('sNaN'))");
  assert.equal(r.exc, 'InvalidOperation', r.raw);
  const r2 = await runApp("from fractions import Fraction\nfrom decimal import Decimal\nprint(Fraction(1, 2) >= Decimal('sNaN'))");
  assert.equal(r2.exc, 'InvalidOperation', r2.raw);
});

test('R11-07: Fraction == Decimal(NaN) は False のまま、有限・無限大の順序比較は回帰なし', async () => {
  const r = await runApp("from fractions import Fraction\nfrom decimal import Decimal\nprint(Fraction(1, 2) == Decimal('NaN'), Fraction(1, 2) < Decimal('Infinity'), Fraction(1, 2) > Decimal('-Infinity'), Fraction(1, 2) < Decimal('0.6'))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'False True True True');
});

/* ---------------- R11-14：make_dataclass の init=False と引数順序規則 ---------------- */

test('R11-14: init=False 既定値フィールドの後に非既定値フィールドを置ける', async () => {
  const r = await runApp("from dataclasses import make_dataclass, field\nC = make_dataclass('C', [('y', int, field(default=5, init=False)), 'x'])\nprint(C(1))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'C(y=5, x=1)');
});

test('R11-14: init=False default_factory の後でも同様、通常の順序違反は TypeError のまま', async () => {
  const r = await runApp("from dataclasses import make_dataclass, field\nC = make_dataclass('C', [('y', list, field(default_factory=list, init=False)), 'x'])\nprint(C(3))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'C(y=[], x=3)');
  const r2 = await runApp("from dataclasses import make_dataclass, field\nC = make_dataclass('C', [('a', int, field(default=1)), 'b'])");
  assert.equal(r2.exc, 'TypeError', r2.raw);
  assert.ok(r2.raw.includes("non-default argument 'b' follows default argument"), r2.raw);
});

/* ---------------- R11-15：Group.display_name の None 保持 ---------------- */

test('R11-15: Group()／Group(None, ()) の display_name は None', async () => {
  const r = await runApp("from email.headerregistry import Group\nprint(repr(Group().display_name), repr(Group(None, ()).display_name), repr(Group(display_name=None, addresses=()).display_name))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'None None None');
});

test('R11-15: 位置引数・明示の空文字列は従来どおり保持される', async () => {
  const r = await runApp("from email.headerregistry import Group\nprint(repr(Group('Team', ()).display_name), repr(Group('', ()).display_name), repr(Group(display_name='', addresses=()).display_name), Group().addresses, str(Group()))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "'Team' '' '' () None:;");
});

/* ---------------- R11-16：hmac digestmod 型ディスパッチ ---------------- */

test('R11-16: digestmod に関数（hashlib.sha256）を渡せる', async () => {
  const r = await runApp("import hmac, hashlib\nprint(hmac.new(b'k', b'm', hashlib.sha256).name, hmac.HMAC(b'k', b'm', hashlib.md5).name)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'hmac-sha256 hmac-md5');
});

test('R11-16: callable と文字列名で hexdigest が一致する', async () => {
  const r = await runApp("import hmac, hashlib\nprint(hmac.new(b'k', b'm', hashlib.sha256).hexdigest())");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'b60090e3052297aeb5a080889ce2fc4bca957e756faeb4df7d31800ca1e771ec');
  const r2 = await runApp("import hmac, hashlib\nprint(hmac.digest(b'k', b'm', hashlib.sha256).hex())");
  assert.equal(r2.exc, null, r2.raw);
  assert.equal(r2.out, 'b60090e3052297aeb5a080889ce2fc4bca957e756faeb4df7d31800ca1e771ec');
});

test('R11-16: HASH オブジェクトは AttributeError、その他の非 callable も AttributeError', async () => {
  const r = await runApp("import hmac, hashlib\nprint(hmac.new(b'k', b'm', hashlib.sha256()))");
  assert.equal(r.exc, 'AttributeError', r.raw);
  assert.ok(r.raw.includes("'_hashlib.HASH' object has no attribute 'new'"), r.raw);
  const r2 = await runApp("import hmac\nprint(hmac.new(b'k', b'm', 42))");
  assert.equal(r2.exc, 'AttributeError', r2.raw);
});

test('R11-16: 文字列名・省略時 TypeError は従来どおり', async () => {
  const r = await runApp("import hmac\nprint(hmac.new(b'k', b'm', 'SHA256').name)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'hmac-sha256');
  const r2 = await runApp("import hmac\nprint(hmac.new(b'k', b'm'))");
  assert.equal(r2.exc, 'TypeError', r2.raw);
  const r3 = await runApp("import hmac\nprint(hmac.new(b'k', b'm', None))");
  assert.equal(r3.exc, 'TypeError', r3.raw);
});

/* ---------------- PYREFA-01：Cookie の位置引数マッピング ---------------- */

test('PYREFA-01: Cookie の最後尾 {} は rest であり rfc2109 は False', async () => {
  const r = await runApp("import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.rfc2109)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'False');
});

test('PYREFA-01: rest 辞書は非標準属性になり、17番目の rfc2109 が属性になる', async () => {
  const r = await runApp("import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {'x': 'y'}, True)\nprint(c.rfc2109, c.has_nonstandard_attr('x'), c.get_nonstandard_attr('x'), c._rest)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "True True y {'x': 'y'}");
});

test('PYREFA-01: Cookie に rest 属性は公開されない（実物どおり AttributeError）', async () => {
  const r = await runApp("import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.rest)");
  assert.equal(r.exc, 'AttributeError', r.raw);
});

/* ---------------- PYREFA-02：DefaultCookiePolicy の既定値 ---------------- */

test('PYREFA-02: strict_rfc2965_unverifiable の既定値は True、他の属性は従来どおり', async () => {
  const r = await runApp("import http.cookiejar\np = http.cookiejar.DefaultCookiePolicy()\nprint(p.strict_rfc2965_unverifiable, p.strict_domain, p.netscape, p.rfc2965, p.hide_cookie2, p.strict_ns_domain, p.strict_ns_unverifiable, p.strict_ns_set_initial_dollar, p.strict_ns_set_path, p.rfc2109_as_netscape, p.secure_protocols)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "True False True False False 0 False False False None ('https', 'wss')");
});

test('PYREFA-02: キーワードでの上書きは従来どおり効く', async () => {
  const r = await runApp("import http.cookiejar\np = http.cookiejar.DefaultCookiePolicy(strict_rfc2965_unverifiable=False, strict_domain=True)\nprint(p.strict_rfc2965_unverifiable, p.strict_domain)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'False True');
});

/* ---------------- PYREFA-03：MimeTypes.types_map の型 ---------------- */

test('PYREFA-03: types_map／types_map_inv は tuple、encodings_map／suffix_map は dict のまま', async () => {
  const r = await runApp("import mimetypes\nm = mimetypes.MimeTypes()\nprint(type(m.types_map).__name__, type(m.types_map_inv).__name__, type(m.encodings_map).__name__, type(m.suffix_map).__name__, type(mimetypes.types_map).__name__)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'tuple tuple dict dict dict');
});

test('PYREFA-03: (非厳格, 厳格) の中身と逆引きリストが実物どおり', async () => {
  const r = await runApp("import mimetypes\nm = mimetypes.MimeTypes()\nprint(len(m.types_map), len(m.types_map[0]), len(m.types_map[1]), m.types_map[1].get('.html'), m.types_map[0].get('.webp'), m.types_map_inv[1]['text/html'], len(m.types_map_inv[0]), len(m.types_map_inv[1]))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "2 9 149 text/html image/webp ['.html', '.htm'] 6 95");
});

test('PYREFA-03: add_type は厳格側へ入り、guess 系は回帰なし', async () => {
  const r = await runApp("import mimetypes\nm = mimetypes.MimeTypes()\nm.add_type('text/x-foo', '.foo')\nprint(m.types_map[1].get('.foo'), m.types_map[0].get('.foo'), m.guess_type('a.html'), m.guess_type('a.foo'), m.guess_extension('text/html'))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "text/x-foo None ('text/html', None) ('text/x-foo', None) .html");
});
