/* 高度モード B7 G7: quopri モジュール。
* encodestring/decodestring は binascii の QP コアと同一意味論（CPython 実走で照合済み）。
* encode/decode はストリーム（ファイルオブジェクト）前提のため未対応。 */
import { registerStdlibModule } from './stdlib-registry.js';
import { makeBytesVal, bytesArr, unkRet, unsupportedFn } from './impl-advanced-g7-common.js';
import { qpEncodeArr, qpDecodeArr } from './impl-advanced-binascii.js';

const strBytes = (s) => [...s].map((c) => c.charCodeAt(0));

function dataBytes(ctx, v, fname) {
  const a = bytesArr(v);
  if (a !== null) return a;
  if (typeof v === 'string') return strBytes(v);
  if (ctx.isUnk(v)) return null;
  ctx.err('TypeError', 'argument should be a bytes-like object, not ' + ctx.typeName(v), '');
  return null;
}
/* CONV-R2-PYREF：encodestring は CPython 3.12.3 実走で str を TypeError にする
 * （decodestring は str を受け付けるため dataBytes のまま）。 */
function dataBytesStrict(ctx, v, fname) {
  const a = bytesArr(v);
  if (a !== null) return a;
  if (ctx.isUnk(v)) return null;
  ctx.err('TypeError', 'argument should be a bytes-like object, not ' + ctx.typeName(v), '');
  return null;
}

registerStdlibModule('quopri', {
  functions: {
    encodestring: (ctx, args, kwargs) => {
      /* 実 CPython 3.12.3：第1引数名は s（input ではない。B9-15 是正） */
      for (const k of Object.keys(kwargs)) if (!['s', 'quotetabs', 'header'].includes(k)) ctx.err('TypeError', "encodestring() got an unexpected keyword argument '" + k + "'", '');
      const a = dataBytesStrict(ctx, args[0] !== undefined ? args[0] : kwargs.s, 'quopri.encodestring'); if (a === null) return unkRet(ctx, 'quopri.encodestring の入力');
      const kw = (name, idx, def) => (name in kwargs ? !!ctx.truthy(kwargs[name]) : (args.length > idx ? !!ctx.truthy(args[idx]) : def));
      return makeBytesVal(qpEncodeArr(a, {
        quotetabs: kw('quotetabs', 1, false),
        istext: kw('istext', 2, true),
        header: kw('header', 3, false),
      }));
    },
    decodestring: (ctx, args, kwargs) => {
      for (const k of Object.keys(kwargs)) if (!['s', 'header'].includes(k)) ctx.err('TypeError', "decodestring() got an unexpected keyword argument '" + k + "'", '');
      const a = dataBytes(ctx, args[0] !== undefined ? args[0] : kwargs.s, 'quopri.decodestring'); if (a === null) return unkRet(ctx, 'quopri.decodestring の入力');
      const header = 'header' in kwargs ? !!ctx.truthy(kwargs.header) : (args.length > 1 ? !!ctx.truthy(args[1]) : false);
      return makeBytesVal(qpDecodeArr(a, header));
    },
    encode: unsupportedFn('quopri.encode', '入力・出力ストリーム（ファイルオブジェクト）を前提とするため'),
    decode: unsupportedFn('quopri.decode', '入力・出力ストリーム（ファイルオブジェクト）を前提とするため'),
  },
});
export {};
