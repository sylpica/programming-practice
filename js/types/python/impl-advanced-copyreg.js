/* 高度モード B7 G13：copyreg（2件）。
 * 一次情報：CPython 3.12.3 の Lib/copyreg.py。pickle() は呼び出し可能性を
 * 検証して dispatch_table に登録し、constructor_ob があれば constructor()
 * を呼ぶ。constructor() は呼び出し可能性の検証のみで None を返す。
 * 登録表はモジュール内状態として保持する（dispatch_table 自体は本群の
 * リファレンス項目外。pickle モジュール本体との接続は基盤要請として
 * 報告書に挙げる）。 */
import { registerStdlibModule, registerStdlibClass, makeNative, registerRunStateReset } from './stdlib-registry.js';
import {
  NONE, NUM, DICT, TUPLE, dictSet, isUnk, isCallableVal,
} from './impl-advanced-g13-common.js';

const dispatchTable = new Map();
/* バッチ100 A2（PYI1-07 是正）：copyreg.dispatch_table は実 CPython
 * 3.12.3 ではモジュール属性として存在し、初期状態で complex と
 * types.UnionType の2件が登録されている。従来は属性自体が無く
 * AttributeError になっていた。実 dict 値として公開し、pickle() の
 * 登録を同期させる。値がネイティブ呼び出し可能を含むため原状
 * スナップショットの複製対象外となり、実行ごとの初期化はこちらで行う。 */
registerStdlibClass('copyreg.pickle_complex', {
  typeName: 'builtin_function_or_method',
  call: (ctx, self, args) => {
    const c = args[0];
    if (c && c.__complex) return TUPLE([{ __builtin: 'complex' }, TUPLE([NUM(c.__complex.re, true), NUM(c.__complex.im, true)])]);
    return ctx.unk('copyreg.pickle_complex の結果');
  },
  truthy: () => true,
});
registerStdlibClass('copyreg.pickle_union', {
  typeName: 'builtin_function_or_method',
  /* 実物は types.UnionType の __reduce_ex__ 経由の組を返す。ここでは
   * 素性不明の値を返さず未確定に倒す（安全側）。 */
  call: (ctx) => ctx.unk('copyreg.pickle_union の結果'),
  truthy: () => true,
});
const dispatchTableVal = DICT();
function resetDispatchTable() {
  dispatchTable.clear();
  dispatchTableVal.__dict.clear();
  dictSet(dispatchTableVal, { __builtin: 'complex' }, makeNative('copyreg.pickle_complex', {}));
  dictSet(dispatchTableVal, { __ncls: 'types.UnionType' }, makeNative('copyreg.pickle_union', {}));
}
resetDispatchTable();
/* F2 是正：登録済みディスパッチ表は実行ごとに初期化する */
registerRunStateReset(resetDispatchTable);
function typeKey(ctx, v) {
  if (v && v.__ncls) return 'cls:' + v.__ncls;
  if (v && v.__builtin) return 'builtin:' + v.__builtin;
  if (v && v.__native) return 'native:' + v.__native;
  return 'val:' + ctx.repr(v);
}

registerStdlibModule('copyreg', {
  data: { dispatch_table: dispatchTableVal },
  functions: {
    pickle: (ctx, args, kwargs) => {
      const names = ['ob_type', 'pickle_function', 'constructor_ob'];
      const all = [...args];
      for (const k of Object.keys(kwargs || {})) {
        const idx = names.indexOf(k);
        if (idx === -1) ctx.err('TypeError', "pickle() got an unexpected keyword argument '" + k + "'", '');
        if (idx < args.length) ctx.err('TypeError', "pickle() got multiple values for argument '" + k + "'", '');
        all[idx] = kwargs[k];
      }
      if (all.length < 2 || all.length > 3 || all[0] === undefined || all[1] === undefined) ctx.err('TypeError', 'pickle() takes 2 to 3 positional arguments but ' + args.length + ' were given', '');
      const [obType, fn, ctorOb] = all;
      if (isUnk(obType) || isUnk(fn)) return UNK('copyreg.pickle');
      if (!isCallableVal(fn)) ctx.err('TypeError', 'reduction functions must be callable', '');
      dispatchTable.set(typeKey(ctx, obType), fn);
      dictSet(dispatchTableVal, obType, fn); /* PYI1-07：公開 dict へ同期 */
      if (all.length === 3 && ctorOb !== undefined && !ctx.isNone(ctorOb)) {
        if (isUnk(ctorOb)) return UNK('copyreg.pickle');
        if (!isCallableVal(ctorOb)) ctx.err('TypeError', 'constructors must be callable', '');
      }
      return NONE;
    },
    constructor: (ctx, args, kwargs) => {
      for (const k of Object.keys(kwargs || {})) {
        if (k !== 'object') ctx.err('TypeError', "constructor() got an unexpected keyword argument '" + k + "'", '');
        if (args.length) ctx.err('TypeError', "constructor() got multiple values for argument 'object'", '');
        args = [kwargs[k]];
      }
      if (args.length !== 1) ctx.err('TypeError', 'constructor() takes exactly one argument (' + args.length + ' given)', '');
      if (isUnk(args[0])) return UNK('copyreg.constructor');
      if (!isCallableVal(args[0])) ctx.err('TypeError', 'constructors must be callable', '');
      return NONE;
    },
  },
});
