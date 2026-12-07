/* 高度モード B7 G11：gzip モジュール（9件）。
 * 一次情報：公式ドキュメント 3.15（library/gzip）と CPython 3.12.3 実走。
 * BadGzipFile（OSError のサブクラス）は対応付け。GzipFile と open は
 * 実ファイル前提で未対応。
 * X1 での再裁定（2026-11-20）：decompress は zlib の inflate 基盤で
 * マルチメンバー連結まで再現し対応化。compress は mtime の既定値が現在
 * 時刻で非決定的なうえ、deflate 本体のバイト列も zlib 実装依存のため
 * 未対応（理由を具体化して未検証から変更）。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { unsupportedFn, unsupportedClass, excDef } from './impl-advanced-g11-common.js';
import { inflateWrapped } from './impl-advanced-zlib.js';

const FILE_REASON = '実ファイルを対象とし、エンジンに実ファイルシステムが無い';
const COMPRESS_REASON = 'mtime の既定値が現在時刻で非決定的なうえ、deflate 本体のバイト列も zlib C 実装のマッチ選択に依存し、忠実に再現できない';

function bytesArg(ctx, v) {
  if (typeof v === 'string') ctx.err('TypeError', "a bytes-like object is required, not 'str'", '');
  if (ctx.isUnk(v)) return null;
  if (PyAPI.isBytesLike(v)) return PyAPI.bytesOf(v).slice();
  if (PyAPI.isMemview(v)) return PyAPI.mvBytes(v);
  ctx.err('TypeError', "a bytes-like object is required, not '" + ctx.typeName(v) + "'", '');
  return null;
}

registerStdlibModule('gzip', {
  functions: {
    compress: unsupportedFn('gzip.compress()', COMPRESS_REASON),
    decompress: (ctx, args, kwargs) => {
      const data = bytesArg(ctx, args[0]);
      if (data === null) return ctx.unk('展開結果');
      const out = [];
      let rest = data;
      while (rest.length > 0) {
        if (rest.length < 2 || rest[0] !== 0x1F || rest[1] !== 0x8B) {
          ctx.err('gzip.BadGzipFile', 'Not a gzipped file (' + ctx.repr(PyAPI.BYTESV(rest.slice(0, 2))) + ')', '');
        }
        const r = inflateWrapped(rest, 31, 67108864);
        if (r.err) {
          if (r.err.msg === 'incorrect data check') ctx.err('gzip.BadGzipFile', 'CRC check failed', '');
          if (r.err.msg === 'incorrect length check') ctx.err('gzip.BadGzipFile', 'Incorrect length of data produced', '');
          ctx.err('zlib.error', 'Error -3 while decompressing data: ' + r.err.msg, '');
        }
        if (!r.ended) ctx.err('EOFError', 'Compressed file ended before the end-of-stream marker was reached', '');
        out.push(...r.out);
        rest = rest.slice(r.consumed);
      }
      return PyAPI.BYTESV(out);
    },
    open: unsupportedFn('gzip.open()', FILE_REASON),
  },
  classes: {
    GzipFile: unsupportedClass('GzipFile', 'gzip.GzipFile', FILE_REASON),
    BadGzipFile: excDef('BadGzipFile', 'gzip.BadGzipFile', ['OSError']),
  },
});
