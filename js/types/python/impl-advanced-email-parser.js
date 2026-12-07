/* 高度モード B7 G10：email.parser（文字列解析。CPython 3.12.3 実走照合）。
 * Bytes 系は bytes 表現が UNK のため未検証（未登録）。Parser.parse は
 * ファイルオブジェクト前提のため未検証。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { parseMessageText } from './impl-advanced-email-message.js';
const { NONE } = PyAPI;
function parserClass(qual, typeName, headOnly) {
  return {
    typeName,
    construct: (ctx, args, kwargs) => ctx.native(qual, { headOnly: !!headOnly, qual: policyQual(kwargs) }),
    methods: {
      parsestr: (ctx, self, args) => {
        const text = ctx.str(args[0]) ?? '';
        /* バッチ101 A2a（F25B-04 是正）：HeaderParser（headersonly）でも
         * CPython は本文を payload として保持する（実測：get_payload() は
         * 'body'）。本文を切り捨てると payload が '' になるため、全文を
         * parseMessageText へ渡す（同関数は先頭の空行までをヘッダとして
         * 解釈し、残りを payload に入れる）。 */
        return parseMessageText(ctx, text, self.data.qual || 'email.message.Message');
      },
    },
  };
}
function feedParserClass(qual, typeName) {
  return {
    typeName,
    construct: (ctx) => ctx.native(qual, { buf: '' }),
    methods: {
      feed: (ctx, self, args) => { self.data.buf += ctx.str(args[0]) ?? ''; return NONE; },
      close: (ctx, self) => parseMessageText(ctx, self.data.buf, 'email.message.Message'),
    },
  };
}
/* バッチ100 A2（PYI1-09 是正）：BytesParser／BytesHeaderParser／
 * BytesFeedParser は実 CPython 3.12.3 の email.parser に存在する。
 * 従来は未登録で虚偽 ImportError になっていた。bytes は latin-1 で
 * テキスト化して既存の解析経路へ渡す（ヘッダは ASCII 前提で一致）。
 * policy が EmailPolicy 系なら EmailMessage、compat32 なら Message
 * を返す（実物の policy.message_factory 相当）。 */
function policyQual(kwargs) {
  const p = (kwargs || {}).policy;
  if (p && p.__native === 'email.policy.Compat32') return 'email.message.Message';
  if (p) return 'email.message.EmailMessage';
  return 'email.message.Message';
}
function bytesToText(ctx, v) {
  if (v && v.__bytes) return v.__bytes.map((b) => String.fromCharCode(b)).join('');
  const s = ctx.str(v);
  return s === null || s === undefined ? '' : s;
}
function bytesParserClass(qual, typeName, headOnly) {
  return {
    typeName,
    construct: (ctx, args, kwargs) => ctx.native(qual, { headOnly: !!headOnly, qual: policyQual(kwargs) }),
    methods: {
      parsebytes: (ctx, self, args) => {
        const text = bytesToText(ctx, args[0]);
        /* バッチ101 A2a（F25B-04 是正）：文字列版と同じく本文を保持する。 */
        return parseMessageText(ctx, text, self.data.qual);
      },
    },
  };
}
function bytesFeedParserClass(qual, typeName) {
  return {
    typeName,
    construct: (ctx, args, kwargs) => ctx.native(qual, { buf: '', qual: policyQual(kwargs) }),
    methods: {
      feed: (ctx, self, args) => { self.data.buf += bytesToText(ctx, args[0]); return NONE; },
      close: (ctx, self) => parseMessageText(ctx, self.data.buf, self.data.qual),
    },
  };
}
registerStdlibModule('email.parser', {
  classes: {
    Parser: parserClass('email.parser.Parser', 'Parser', false),
    HeaderParser: parserClass('email.parser.HeaderParser', 'HeaderParser', true),
    FeedParser: feedParserClass('email.parser.FeedParser', 'FeedParser'),
    BytesParser: bytesParserClass('email.parser.BytesParser', 'BytesParser', false),
    BytesHeaderParser: bytesParserClass('email.parser.BytesHeaderParser', 'BytesHeaderParser', true),
    BytesFeedParser: bytesFeedParserClass('email.parser.BytesFeedParser', 'BytesFeedParser'),
  },
});
