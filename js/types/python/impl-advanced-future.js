/* 高度モード拡張 E10：__future__／atexit モジュール。
 * __future__ の _Feature 値は CPython 3.12.3 の実測値（リリースタプルと
 * compiler_flag）に固定する。atexit は登録・解除というメモリ内状態だけを
 * 再現し、コールバックは実行終了時に呼ばれない（本アプリの実行モデルに
 * プロセス終了が無いため。その旨は項目の caution で開示する）。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';

const { NUM, BOOL, NONE, TUPLE, UNK } = PyAPI;
const I = (v) => NUM(v, false);

const rel = (a) => a === null ? NONE : TUPLE([I(a[0]), I(a[1]), I(a[2]), a[3], I(a[4])]);
const featureDef = {
  typeName: '_Feature',
  construct: (ctx, args) => {
    if (args.length !== 3) { ctx.err('TypeError', '_Feature() takes exactly 3 arguments (' + args.length + ' given)', ''); return NONE; }
    return ctx.native('__future__._Feature', { optional: args[0], mandatory: args[1], flag: args[2] });
  },
  attrs: {
    compiler_flag: (ctx, self) => self.data.flag,
  },
  methods: {
    getOptionalRelease: (ctx, self) => self.data.optional,
    getMandatoryRelease: (ctx, self) => self.data.mandatory,
  },
  repr: (ctx, self) => '_Feature(' + ctx.repr(self.data.optional) + ', ' + ctx.repr(self.data.mandatory) + ', ' + ctx.repr(self.data.flag) + ')',
};
/* [名前, optional, mandatory, compiler_flag]（CPython 3.12.3 実測） */
const FEATURES = [
  ['nested_scopes', [2, 1, 0, 'beta', 1], [2, 2, 0, 'alpha', 0], 16],
  ['generators', [2, 2, 0, 'alpha', 1], [2, 3, 0, 'final', 0], 0],
  ['division', [2, 2, 0, 'alpha', 2], [3, 0, 0, 'alpha', 0], 131072],
  ['absolute_import', [2, 5, 0, 'alpha', 1], [3, 0, 0, 'alpha', 0], 262144],
  ['with_statement', [2, 5, 0, 'alpha', 1], [2, 6, 0, 'alpha', 0], 524288],
  ['print_function', [2, 6, 0, 'alpha', 2], [3, 0, 0, 'alpha', 0], 1048576],
  ['unicode_literals', [2, 6, 0, 'alpha', 2], [3, 0, 0, 'alpha', 0], 2097152],
  ['barry_as_FLUFL', [3, 1, 0, 'alpha', 2], [4, 0, 0, 'alpha', 0], 4194304],
  ['generator_stop', [3, 5, 0, 'beta', 1], [3, 7, 0, 'alpha', 0], 8388608],
  ['annotations', [3, 7, 0, 'beta', 1], null, 16777216],
];
const futureData = {};
for (const [name, opt, mand, flag] of FEATURES) {
  futureData[name] = { __native: '__future__._Feature', mod: '__future__', data: { optional: rel(opt), mandatory: rel(mand), flag: I(flag) } };
}
registerStdlibModule('__future__', {
  data: futureData,
  classes: { _Feature: featureDef },
});

function isCallableV(ctx, v) {
  if (!v || typeof v !== 'object') return false;
  return !!(v.__func || v.__builtin || v.__method || v.__bound || v.__class || v.__ncls || v.__native);
}
registerStdlibModule('atexit', {
  functions: {
    register: (ctx, args, kwargs) => {
      const fn = args[0];
      if (!isCallableV(ctx, fn)) { ctx.err('TypeError', 'the first argument must be callable', ''); return NONE; }
      const run = ctx.run;
      (run.e10atexit || (run.e10atexit = [])).push({ fn, args: args.slice(1), kwargs: kwargs || {} });
      return fn;
    },
    unregister: (ctx, args) => {
      const run = ctx.run;
      const list = run.e10atexit || (run.e10atexit = []);
      const fn = args[0];
      for (let i = list.length - 1; i >= 0; i--) if (list[i].fn === fn || ctx.eq(list[i].fn, fn) === true) list.splice(i, 1);
      return NONE;
    },
  },
});
