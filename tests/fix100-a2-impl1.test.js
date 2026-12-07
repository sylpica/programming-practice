// バッチ100 A2 impl1 家族（PYI1-01/02/03/07/08/09）の固定テスト。
// 実 CPython 3.12.3 実測に基づく。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join('\n');
};
const errKind = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length, code);
  return es[0].message;
};

test('fix100-a2-impl1 base64 altchars（PYI1-01）', async () => {
  assert.equal(await out1("import base64\nprint(base64.b64encode(b'hello', altchars=b'-_'))"), "b'aGVsbG8='");
  assert.equal(await out1("import base64\nprint(base64.b64encode(b'\\xfb\\xff', altchars=b'-_'))"), "b'-_8='");
  assert.equal(await out1("import base64\nprint(base64.b64encode(b'\\xfb\\xff'))"), "b'+/8='");
  assert.equal(await out1("import base64\nprint(base64.b64encode(b'a', altchars=b'+/'))"), "b'YQ=='");
  // 位置引数形も従来どおり
  assert.equal(await out1("import base64\nprint(base64.b64encode(b'\\xfb\\xff', b'-_'))"), "b'-_8='");
  // standard_/urlsafe_ は CPython でも altchars を受けない（未確定→誤値チェック：虚偽受理にしない）
  assert.match(await errKind("import base64\nprint(base64.standard_b64encode(b'a', altchars=b'-_'))"), /^TypeError/);
});

test('fix100-a2-impl1 argparse 共有 dest の default は先勝ち（PYI1-02）', async () => {
  const P = "import argparse\np = argparse.ArgumentParser()\n";
  assert.equal(await out1(P + "p.add_argument('--flag', action='store_true')\np.add_argument('--no-flag', dest='flag', action='store_false')\nprint(p.parse_args([]).flag, p.parse_args(['--flag']).flag, p.parse_args(['--no-flag']).flag)"), 'False True False');
  assert.equal(await out1(P + "p.add_argument('--no-flag', dest='flag', action='store_false')\np.add_argument('--flag', action='store_true')\nprint(p.parse_args([]).flag)"), 'True');
  assert.equal(await out1(P + "p.add_argument('--x', default='a')\np.add_argument('--y', dest='x', default='b')\nprint(p.parse_args([]).x)"), 'a');
  // set_defaults は action default より優先（実 CPython 実測）
  assert.equal(await out1(P + "p.add_argument('--x', default='a')\np.set_defaults(x='z')\nprint(p.parse_args([]).x, p.get_default('x'))"), 'z z');
  assert.equal(await out1(P + "p.add_argument('--flag', action='store_true')\np.add_argument('--no-flag', dest='flag', action='store_false')\nprint(p.get_default('flag'))"), 'False');
  // 単独登録の従来挙動は不変
  assert.equal(await out1(P + "p.add_argument('--flag', action='store_true')\nprint(p.parse_args([]).flag)"), 'False');
});

test('fix100-a2-impl1 difflib 同率タイブレーク（PYI1-03）', async () => {
  assert.equal(await out1("import difflib\nprint(difflib.get_close_matches('appel', ['apple', 'apply', 'ape']))"), "['apply', 'apple', 'ape']");
  // 非同率ケースは従来どおり
  assert.equal(await out1("import difflib\nprint(difflib.get_close_matches('abc', ['abd', 'abb', 'xyz']))"), "['abd', 'abb']");
});

test('fix100-a2-impl1 copyreg.dispatch_table（PYI1-07）', async () => {
  assert.equal(await out1('import copyreg\nprint(copyreg.dispatch_table is not None)'), 'True');
  assert.equal(await out1('import copyreg\nprint(len(copyreg.dispatch_table))'), '2');
  assert.equal(await out1('import copyreg\nprint(copyreg.dispatch_table.get(complex)(1 + 2j))'), "(<class 'complex'>, (1.0, 2.0))");
  assert.equal(await out1('import copyreg, types\nprint(copyreg.dispatch_table.get(types.UnionType) is not None)'), 'True');
  // pickle() の登録が公開 dict に同期する
  assert.equal(await out1('import copyreg\nclass C:\n    pass\ndef f(c):\n    return (C, ())\ncopyreg.pickle(C, f)\nprint(copyreg.dispatch_table[C] is f, len(copyreg.dispatch_table))'), 'True 3');
});

test('fix100-a2-impl1 glob.has_magic（PYI1-08）', async () => {
  assert.equal(await out1("import glob\nprint(glob.escape('[abc]'), glob.has_magic('a*'), glob.has_magic('abc'))"), '[[]abc] True False');
  assert.equal(await out1("import glob\nprint(glob.has_magic('a?'), glob.has_magic('a['), glob.has_magic(b'x*'))"), 'True True True');
  assert.equal(await out1("import glob\nprint(glob.has_magic('plain.txt'))"), 'False');
  // バッチ101 A2a（F25B-05）：s キーワード形は受理が正しい（双方一致）
  assert.equal(await out1("import glob\nprint(glob.has_magic(s='a*'))"), 'True');
  // recursive は CPython 3.12.3 実測で TypeError（虚偽受理の是正）
  assert.match(await errKind("import glob\nprint(glob.has_magic('a*', recursive=True))"), /^TypeError：has_magic\(\) got an unexpected keyword argument 'recursive'/);
  assert.match(await errKind("import glob\nprint(glob.has_magic('a*', bogus=1))"), /^TypeError：has_magic\(\) got an unexpected keyword argument 'bogus'/);
  assert.match(await errKind("import glob\nprint(glob.has_magic('a*', s='b'))"), /^TypeError：has_magic\(\) got multiple values for argument 's'/);
  // 同型確認：escape の recursive も CPython 3.12.3 では TypeError
  assert.match(await errKind("import glob\nprint(glob.escape('a*', recursive=True))"), /^TypeError：escape\(\) got an unexpected keyword argument 'recursive'/);
});

test('fix100-a2-impl1 email.parser.BytesParser（PYI1-09）', async () => {
  assert.equal(await out1("from email import policy\nfrom email.parser import BytesParser\nm = BytesParser(policy=policy.default).parsebytes(b'Subject: hi\\n\\nbody')\nprint(m['Subject'])"), 'hi');
  assert.equal(await out1("from email.parser import BytesParser\nm = BytesParser().parsebytes(b'Subject: yo\\nFrom: a@b\\n\\nx')\nprint(m['Subject'], m['From'])"), 'yo a@b');
  // バッチ101 A2a（F25B-04）：実 CPython 3.12.3 実測では HeaderParser 系でも
  // get_payload() は 'body' を返すため、バッチ100 の '' 固定を変更した。
  assert.equal(await out1("from email.parser import BytesHeaderParser\nm = BytesHeaderParser().parsebytes(b'Subject: h\\n\\nbody')\nprint(m['Subject'], m.get_payload())"), 'h body');
  assert.equal(await out1("from email.parser import HeaderParser\nm = HeaderParser().parsestr('Subject: h\\n\\nbody')\nprint(m['Subject'], m.get_payload())"), 'h body');
  assert.equal(await out1("from email.parser import BytesFeedParser\nf = BytesFeedParser()\nf.feed(b'Subject: f\\n\\n')\nm = f.close()\nprint(m['Subject'])"), 'f');
  // 文字列 Parser 経由の従来挙動は不変
  assert.equal(await out1("from email.parser import Parser\nm = Parser().parsestr('Subject: s\\n\\nbody')\nprint(m['Subject'])"), 's');
});
