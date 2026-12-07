/* 高度モード B7 G11：marshal モジュール（5件）。
 * 一次情報：公式ドキュメント 3.15（library/marshal）と CPython 3.12.3 実走。
 * X1：loads を形式バージョン4の読み取りとして実値実装（決定的な解析で
 * CPython 3.12.3 と照合）。dumps は出力バイト列が CPython の参照カウントと
 * 文字列インターン状態に依存し、エンジンの値モデルでは追跡できないため
 * 未対応に決着。dump はファイル前提で未対応。version（=4）は対応。
 * Y4（拡張フェーズ3）：load を対応化。loads の中核をファイルオブジェクト
 * （BytesIO／仮想 FS）から再利用し、連結オブジェクトの継続読み込みにも
 * 対応する（ファイル単位の継続状態を WeakMap で保持）。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { I, unsupportedFn } from './impl-advanced-g11-common.js';

const DUMPS_REASON = 'marshal の出力バイト列は CPython の参照カウント（共有オブジェクトへの参照フラグ付与）と文字列のインターン状態に依存し、エンジンの値モデルでは追跡できない';

function marshalLoads(ctx, input, startPos = 0, endPosOut = null) {
  const bytes = PyAPI.bytesOf(input);
  let pos = startPos;
  const refs = [];
  const eof = () => ctx.err('EOFError', 'EOF read where object expected', '');
  const rb = () => { if (pos >= bytes.length) eof(); return bytes[pos++]; };
  const rbytes = (n) => { if (pos + n > bytes.length) eof(); const out = bytes.slice(pos, pos + n); pos += n; return out; };
  const ri32 = () => { const b = rbytes(4); return (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)); };
  const dv = new DataView(new ArrayBuffer(8));
  const rf64 = () => { const b = rbytes(8); for (let i = 0; i < 8; i++) dv.setUint8(i, b[i]); return dv.getFloat64(0, true); };
  const textFloat = () => {
    const n = rb();
    const s = rbytes(n).map((c) => String.fromCharCode(c)).join('');
    return parseFloat(s);
  };
  const badType = () => ctx.err('ValueError', 'bad marshal data (unknown type code)', '');
  function readObj() {
    const t = rb();
    const flag = (t & 0x80) !== 0;
    const code = String.fromCharCode(t & 0x7f);
    let refIdx = -1;
    const reserve = () => { if (flag) { refIdx = refs.length; refs.push(null); } };
    const commit = (v) => {
      if (flag) {
        if (refIdx < 0) { refIdx = refs.length; refs.push(v); }
        else refs[refIdx] = v;
      }
      return v;
    };
    switch (code) {
      case '0': return null; // NULL（辞書の終端マーカー。loads の値としては現れない）
      case 'N': return commit(PyAPI.NONE);
      case 'F': return commit(PyAPI.BOOL(false));
      case 'T': return commit(PyAPI.BOOL(true));
      case 'S': ctx.err('ValueError', 'bad marshal data (StopIteration は値として復元できない)', ''); return null;
      case '.': return commit(PyAPI.ELLIPSIS);
      case 'i': { const v = ri32(); return commit(I(v)); }
      case 'I': {
        const b = rbytes(8);
        let v = 0n;
        for (let i = 7; i >= 0; i--) v = (v << 8n) | BigInt(b[i]);
        if (v >= (1n << 63n)) v -= (1n << 64n);
        if (v > 9007199254740991n || v < -9007199254740991n) return commit(PyAPI.NUM(v));
        return commit(I(Number(v)));
      }
      case 'l': {
        let n = ri32();
        const neg = n < 0;
        if (neg) n = -n;
        let v = 0n;
        for (let i = 0; i < n; i++) { const b = rbytes(2); v |= BigInt(b[0] | (b[1] << 8)) << BigInt(15 * i); }
        if (neg) v = -v;
        if (v > 9007199254740991n || v < -9007199254740991n) return commit(PyAPI.NUM(v));
        return commit(I(Number(v)));
      }
      case 'g': return commit(PyAPI.NUM(rf64(), true));
      case 'f': return commit(PyAPI.NUM(textFloat(), true));
      case 'y': { const re = rf64(); const im = rf64(); return commit(PyAPI.CXV(re, im)); }
      case 'x': { const re = textFloat(); const im = textFloat(); return commit(PyAPI.CXV(re, im)); }
      case 's': { const n = ri32(); return commit(PyAPI.BYTESV(rbytes(n))); }
      case 'u': case 't': case 'a': case 'A': {
        const n = ri32();
        const raw = rbytes(n);
        return commit(PyAPI.decodeBytesToStr(raw, 'utf-8', 'surrogatepass', (kind, msg, fix) => ctx.err(kind, msg, fix || '')));
      }
      case 'z': case 'Z': { const n = rb(); const raw = rbytes(n); return commit(PyAPI.decodeBytesToStr(raw, 'utf-8', 'surrogatepass', (kind, msg, fix) => ctx.err(kind, msg, fix || ''))); }
      case '(': case ')': {
        const n = code === '(' ? ri32() : rb();
        reserve();
        const items = [];
        for (let i = 0; i < n; i++) items.push(readObj());
        return commit(PyAPI.TUPLE(items));
      }
      case '[': {
        const n = ri32();
        reserve();
        const items = [];
        for (let i = 0; i < n; i++) items.push(readObj());
        return commit(PyAPI.LIST(items));
      }
      case '{': {
        reserve();
        const entries = [];
        while (true) {
          const k = readObj();
          if (k === null) break;
          const v = readObj();
          entries.push({ k, v });
        }
        const d = PyAPI.DICT();
        for (const e of entries) PyAPI.dictSet(d, e.k, e.v);
        return commit(d);
      }
      case '<': case '>': {
        const n = ri32();
        reserve();
        const items = [];
        for (let i = 0; i < n; i++) items.push(readObj());
        return commit(code === '<' ? PyAPI.SET(items) : PyAPI.FROZENSET(items));
      }
      case 'r': {
        const idx = ri32();
        if (idx < 0 || idx >= refs.length || refs[idx] === null) ctx.err('ValueError', 'bad marshal data (invalid reference)', '');
        return refs[idx];
      }
      case 'c': {
        ctx.diag('未検証：marshal のコードオブジェクトはエンジンに値表現が無いため復元できません');
        return ctx.unk('コードオブジェクト');
      }
      default: badType(); return null;
    }
  }
  const v = readObj();
  if (v === null) badType();
  if (endPosOut) endPosOut.pos = pos;
  return v;
}

/* Y4：load() 用にファイルオブジェクトへ紐付けた継続状態（残バッファと位置）。
 * 対象はメモリ上のファイル（BytesIO／仮想 FS）なので、初回に残り全量を
 * バッファへ取り込んでから位置を進める（連結した複数オブジェクトの
 * 継続読み込みも実 CPython と一致する）。 */
const loadStates = new WeakMap();
function marshalLoad(ctx, file) {
  let st = loadStates.get(file);
  if (!st) { st = { buf: [], pos: 0, drained: false }; loadStates.set(file, st); }
  if (!st.drained) {
    for (;;) {
      const chunk = ctx.callKw({ __method: true, obj: file, name: 'read' }, [I(65536)], {});
      if (typeof chunk === 'string') ctx.err('TypeError', "a bytes-like object is required, not 'str'", '');
      const arr = PyAPI.bytesOf(chunk);
      if (!arr || arr.length === 0) break;
      for (const b of arr) st.buf.push(b);
    }
    st.drained = true;
  }
  const end = {};
  const v = marshalLoads(ctx, PyAPI.BYTESV(st.buf), st.pos, end);
  st.pos = end.pos;
  return v;
}

registerStdlibModule('marshal', {
  data: { version: I(4) },
  functions: {
    dumps: unsupportedFn('marshal.dumps()', DUMPS_REASON),
    loads: (ctx, args) => {
      if (!args.length || !PyAPI.isBytesLike(args[0])) ctx.err('TypeError', "a bytes-like object is required, not '" + (args.length ? ctx.typeName(args[0]) : 'NoneType') + "'", 'loads() には bytes 系を渡してください');
      return marshalLoads(ctx, args[0]);
    },
    dump: unsupportedFn('marshal.dump()', 'ファイルオブジェクトへの書き込みを対象とし、エンジンに実ファイルシステムが無い'),
    load: (ctx, args) => {
      if (!args.length) ctx.err('TypeError', "load() missing 1 required positional argument: 'file'", '');
      return marshalLoad(ctx, args[0]);
    },
  },
});
