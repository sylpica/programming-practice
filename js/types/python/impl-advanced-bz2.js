/* 高度モード B7 G11：bz2 モジュール（21件）。
 * 一次情報：公式ドキュメント 3.15（library/bz2）と CPython 3.12.3 実走。
 * X1：圧縮・展開は bzip2 アルゴリズムのバイト列まで再現する検証が
 * できないため未対応に決着（理由は BYTES_REASON）。BZ2File と open は
 * 実ファイル前提で未対応。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { unsupportedFn, unverifiedFn, unsupportedClass, unverifiedClass } from './impl-advanced-g11-common.js';

const BYTES_REASON = 'bzip2 の圧縮・展開は Burrows-Wheeler 変換とハフマン符号化の実装依存のバイト列であり、本エンジンでは忠実な再実装の検証ができない';
const FILE_REASON = '実ファイルを対象とし、エンジンに実ファイルシステムが無い';

registerStdlibModule('bz2', {
  functions: {
    compress: unsupportedFn('bz2.compress()', BYTES_REASON),
    decompress: unsupportedFn('bz2.decompress()', BYTES_REASON),
    open: unsupportedFn('bz2.open()', FILE_REASON),
  },
  classes: {
    BZ2Compressor: unsupportedClass('BZ2Compressor', 'bz2.BZ2Compressor', BYTES_REASON),
    BZ2Decompressor: unsupportedClass('BZ2Decompressor', 'bz2.BZ2Decompressor', BYTES_REASON),
    BZ2File: unsupportedClass('BZ2File', 'bz2.BZ2File', FILE_REASON),
  },
});
