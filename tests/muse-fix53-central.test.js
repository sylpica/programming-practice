/* 修正バッチ53 統合コーディネーター中央修正の回帰テスト。
 * PYREF-A §4 が申し送ったエンジン乖離3件を、実 CPython 3.12.3 の実走で
 * 裁定し、エンジン側を是正したもの（文面側は PYREF-A が是正済み）。
 * - dataclasses.replace：未知フィールドは TypeError（__init__ の予期せぬ
 *   キーワード）、init=False フィールド指定は ValueError（実文面どおり）
 * - hmac.new／HMAC：digestmod 省略は TypeError "Missing required
 *   argument 'digestmod'."（'md5' 既定ではない）
 * - email.headerregistry.Group：位置引数 Group('Team', ()) の
 *   display_name が 'Team' になる（空 kwargs に吞まれない）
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
  return { out, exc: p.error ? (m ? m[1] : 'Error') : null, raw: p.error ? p.error.message : '' };
}

test('fix53-central: dataclasses.replace の未知フィールドは TypeError', async () => {
  const pre = "import dataclasses\nP = dataclasses.make_dataclass('P', ['x'])\np = P(1)\n";
  const r1 = await runApp(pre + 'print(dataclasses.replace(p, y=2))');
  assert.equal(r1.exc, 'TypeError', r1.raw);
  assert.ok(r1.raw.includes("unexpected keyword argument 'y'"), r1.raw);
  const r2 = await runApp(pre + 'print(dataclasses.replace(p, x=9).x)');
  assert.equal(r2.exc, null, r2.raw);
  assert.equal(r2.out, '9');
});

test('fix53-central: dataclasses.replace の init=False 指定は ValueError（実文面）', async () => {
  const code = "import dataclasses\nP = dataclasses.make_dataclass('P', ['x', ('y', int, dataclasses.field(default=5, init=False))])\nprint(dataclasses.replace(P(1), y=9))";
  const r = await runApp(code);
  assert.equal(r.exc, 'ValueError', r.raw);
  assert.ok(r.raw.includes("field 'y' is declared with init=False, it cannot be specified with replace()"), r.raw);
});

test('fix53-central: hmac の digestmod 省略は TypeError', async () => {
  const r1 = await runApp("import hmac\nprint(hmac.new(b'k', b'm'))");
  assert.equal(r1.exc, 'TypeError', r1.raw);
  assert.ok(r1.raw.includes("Missing required argument 'digestmod'."), r1.raw);
  const r2 = await runApp("import hmac\nprint(hmac.HMAC(b'k', b'm'))");
  assert.equal(r2.exc, 'TypeError', r2.raw);
  assert.ok(r2.raw.includes("Missing required argument 'digestmod'."), r2.raw);
  const r3 = await runApp("import hmac\nprint(hmac.new(b'k', b'm', 'sha256').name)");
  assert.equal(r3.exc, null, r3.raw);
  assert.equal(r3.out, 'hmac-sha256');
});

test('fix53-central: Group の位置引数が display_name に反映される', async () => {
  const r1 = await runApp("from email.headerregistry import Group\nprint(Group('Team', ()).display_name)");
  assert.equal(r1.exc, null, r1.raw);
  assert.equal(r1.out, 'Team');
  const r2 = await runApp("from email.headerregistry import Group\nprint(Group(display_name='Crew', addresses=()).display_name)");
  assert.equal(r2.exc, null, r2.raw);
  assert.equal(r2.out, 'Crew');
});
