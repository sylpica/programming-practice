/* 高度モード B7 G9：platform モジュール。
 * 拡張フェーズ E1（2026-11-19 フェイリス裁定）：インタプリタ／OS の識別情報のうち
 * プラットフォーム事実は Linux／CPython 3.12.3 の実測値に固定する（項目側で開示）。
 * ホスト名・カーネル版数など個体事実（node／release／version／uname／platform()）は実値化しない。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
const { NUM, BOOL, NONE, LIST, TUPLE, DICT, SET, UNK } = PyAPI;
const I = (v) => NUM(v, false);
const F = (v) => NUM(v, true);
function unsupportedFn(fname, reason) { return (ctx) => { ctx.err('未対応', fname + ' は本アプリの高度モードでは未対応です（' + reason + '）', ''); return UNK(fname); }; }
function unverifiedFn(fname, reason) { return (ctx) => { ctx.diag(fname + '：' + reason + 'のため未検証です。結果を確定しません'); return ctx.unk(fname + ' の結果（未検証）'); }; }
registerStdlibModule('platform', {
  functions: {
    "architecture": () => TUPLE(['64bit', 'ELF']),
    "freedesktop_os_release": unverifiedFn('platform.freedesktop_os_release', '実行環境（OS・CPU・インタプリタビルド）の識別情報であり、エンジンには対応する事実が存在しない'),
    "libc_ver": () => TUPLE(['glibc', '2.39']),
    "mac_ver": () => TUPLE(['', TUPLE(['', '', '']), '']),
    "machine": () => 'x86_64',
    "node": unverifiedFn('platform.node', '実行環境（OS・CPU・インタプリタビルド）の識別情報であり、エンジンには対応する事実が存在しない'),
    "platform": unverifiedFn('platform.platform', '実行環境（OS・CPU・インタプリタビルド）の識別情報であり、エンジンには対応する事実が存在しない'),
    "processor": unverifiedFn('platform.processor', '実行環境（OS・CPU・インタプリタビルド）の識別情報であり、エンジンには対応する事実が存在しない'),
    "python_branch": () => '',
    "python_build": () => TUPLE(['main', 'Aug 31 2026 10:18:26']),
    "python_compiler": () => 'GCC 13.3.0',
    "python_implementation": () => 'CPython',
    "python_revision": () => '',
    "python_version": () => '3.12.3',
    "python_version_tuple": () => TUPLE(['3', '12', '3']),
    "release": unverifiedFn('platform.release', '実行環境（OS・CPU・インタプリタビルド）の識別情報であり、エンジンには対応する事実が存在しない'),
    "system": () => 'Linux',
    "system_alias": (ctx, args, kwargs) => {
      if (args.length !== 3) ctx.err('TypeError', 'system_alias() takes exactly three arguments (' + args.length + ' given)', '');
      let [system, release, version] = args;
      if (typeof system !== 'string' || typeof release !== 'string' || typeof version !== 'string') ctx.err('TypeError', 'system_alias() arguments must be str', '');
      if (system === 'SunOS' && release) {
        const m = release.match(/^(\d+)(.*)$/);
        if (m && parseInt(m[1], 10) >= 5) { system = 'Solaris'; release = String(parseInt(m[1], 10) - 3) + m[2]; }
      }
      return TUPLE([system, release, version]);
    },
    "uname": unverifiedFn('platform.uname', '実行環境（OS・CPU・インタプリタビルド）の識別情報であり、エンジンには対応する事実が存在しない'),
    "version": unverifiedFn('platform.version', '実行環境（OS・CPU・インタプリタビルド）の識別情報であり、エンジンには対応する事実が存在しない'),
    "win32_edition": () => NONE,
    "win32_is_iot": () => BOOL(false),
    "win32_ver": () => TUPLE(['', '', '', ''])
  },
});
