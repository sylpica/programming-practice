/* 高度モード B7 G10：email パッケージの便利関数（文字列版のみ実装。
 * bytes／ファイル版はリファレンス側で未検証／未対応に裁定）。
 * バッチ50統合裁定（第7試行 XDATA 申し送り）：bytes／ファイル版3名は
 * リファレンス項目としては未対応で存在するのに import 表面に露出しておらず、
 * 「email にその名前はありません」という虚偽原因の ImportError になっていた
 * （実 CPython には存在する名前）。他モジュールと同じく unsupportedFn で
 * 登録し、名前を名指す未対応停止に揃えた（理由は各項目の caution と同一）。 */
import { registerStdlibModule } from './stdlib-registry.js';
import { parseMessageText } from './impl-advanced-email-message.js';
import { unsupportedFn } from './impl-advanced-g13-common.js';
registerStdlibModule('email', {
  functions: {
    message_from_string: (ctx, args) => parseMessageText(ctx, ctx.str(args[0]) ?? '', 'email.message.Message'),
    message_from_bytes: unsupportedFn('email.message_from_bytes', 'bytes からのメッセージ生成はパース基盤とポリシーが前提のため'),
    message_from_binary_file: unsupportedFn('email.message_from_binary_file', 'ファイルオブジェクトが前提のため'),
    message_from_file: unsupportedFn('email.message_from_file', 'ファイルオブジェクトが前提のため'),
  },
});
