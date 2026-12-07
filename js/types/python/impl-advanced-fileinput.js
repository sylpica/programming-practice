/* 高度モード拡張 E10：fileinput モジュール（仮想 FS 上）。
 *
 * 実 CPython 3.12.3 で実測した状態意味論に合わせる：反復中の
 * filename()／lineno()／filelineno() はその時点の値を返し、読み終えた
 * 後も filename() は最後のファイル名を保持する。エンジンの反復が
 * ITER 値（{__iter, pos}）を1要素ずつ引くことを利用し、行ごとの
 * メタデータ（所属ファイル・ファイル内行番号）を並行配列で持つ。
 * モデル上の簡略化（項目 caution で開示）：ファイル内容は input()／
 * FileInput() の生成時点で読み込む。標準入力は空（EOF）として扱い、
 * inplace 編集は未対応として停止する。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';
import * as V from './impl-advanced-vfs.js';

const { NUM, BOOL, NONE, UNK } = PyAPI;
const I = (v) => NUM(v, false);

function unsupportedFn(fname, reason) {
  return (ctx) => { ctx.err('未対応', fname + ' は本アプリの高度モードでは未対応です（' + reason + '）', ''); return UNK(fname); };
}
function splitLines(text) {
  const out = [];
  let i = 0;
  while (i < text.length) {
    let j = i;
    while (j < text.length && text[j] !== '\n' && text[j] !== '\r') j++;
    if (j < text.length) {
      if (text[j] === '\r' && text[j + 1] === '\n') j += 2; else j += 1;
      out.push(text.slice(i, j).replace(/\r\n$|\r$/, '\n'));
      i = j;
    } else { out.push(text.slice(i)); i = j; }
  }
  return out;
}
function splitByteLines(bytes) {
  const out = [];
  let start = 0;
  for (let i = 0; i < bytes.length; i++) if (bytes[i] === 10) { out.push(V.BYTES(bytes.slice(start, i + 1))); start = i + 1; }
  if (start < bytes.length) out.push(V.BYTES(bytes.slice(start)));
  return out;
}
/* 全ファイルを読み込み、行配列＋メタデータを構築する。 */
function materialize(ctx, d) {
  const lines = [], meta = [], fileStarts = [];
  d.files.forEach((name, fileIdx) => {
    fileStarts.push(lines.length);
    let fileLines;
    if (d.openhook) {
      const fobj = ctx.callKw(d.openhook, [name, d.binary ? 'rb' : 'r'], {});
      const readFn = { __method: true, obj: fobj, name: 'readline' };
      fileLines = [];
      for (;;) {
        const ln = ctx.callKw(readFn, [], {});
        const empty = typeof ln === 'string' ? ln === '' : (ln && ln.__bytes ? ln.__bytes.length === 0 : true);
        if (empty) break;
        fileLines.push(ln);
      }
      try { ctx.callKw({ __method: true, obj: fobj, name: 'close' }, [], {}); } catch (e) { /* ignore */ }
    } else {
      const fd = V.openPath(ctx, d.st, name, V.O_RDONLY, 0, null);
      const e = V.getFd(ctx, d.st, fd);
      const bytes = e.node.data.slice();
      d.st.fds.delete(fd);
      if (d.binary) fileLines = splitByteLines(bytes);
      else {
        const text = V.utf8Decode(bytes, d.errors);
        if (text === null) { ctx.err('UnicodeDecodeError', "'utf-8' codec can't decode bytes (モデル実装の要約メッセージ)", ''); return; }
        fileLines = splitLines(text);
      }
    }
    fileLines.forEach((ln, k) => { lines.push(ln); meta.push({ fileIdx, fileName: name, fileLineNo: k + 1 }); });
  });
  d.lines = lines; d.meta = meta; d.fileStarts = fileStarts;
}
function syncState(d, self) {
  while (d.syncPos < self.pos) {
    const m = d.meta[d.syncPos];
    if (m) { d.curFileName = m.fileName; d.curFileLineNo = m.fileLineNo; }
    d.lineNo++;
    d.syncPos++;
  }
}
function closeFd(d) {
  if (d.curFd !== null && d.curFd >= 3) d.st.fds.delete(d.curFd);
  d.curFd = null; d.curFdFileIdx = -1;
}
function fiReadline(ctx, self) {
  const d = self.data;
  if (d.closedFlag) return d.binary ? V.BYTES([]) : '';
  if (d.stdinMode) {
    d.started = true;
    if (d.curFileName === null) d.curFileName = '<stdin>';
    return d.binary ? V.BYTES([]) : '';
  }
  syncState(d, self);
  if (self.pos >= d.lines.length) { closeFd(d); return d.binary ? V.BYTES([]) : ''; }
  const v = d.lines[self.pos];
  self.pos++;
  syncState(d, self);
  return v;
}
function makeInstance(ctx, args, kwargs) {
  let files = null;
  const filesArg = kwargs && 'files' in kwargs ? kwargs.files : (args.length >= 1 ? args[0] : NONE);
  if (filesArg && filesArg.__none) files = null;
  else if (typeof filesArg === 'string') files = [filesArg];
  else { const seq = ctx.listOf(filesArg); files = seq ? seq.slice() : null; }
  const inplace = kwargs && 'inplace' in kwargs ? !!ctx.truthy(kwargs.inplace) : (args.length >= 2 ? !!ctx.truthy(args[1]) : false);
  if (inplace) { ctx.err('未対応', 'fileinput の inplace 編集は本アプリの高度モードでは未対応です（実ファイルの書き換えを伴うため）', ''); return NONE; }
  const mode = kwargs && typeof kwargs.mode === 'string' ? kwargs.mode : (args.length >= 4 && typeof args[3] === 'string' ? args[3] : 'r');
  const openhook = kwargs && 'openhook' in kwargs && !(kwargs.openhook && kwargs.openhook.__none) ? kwargs.openhook : (args.length >= 5 && !(args[4] && args[4].__none) ? args[4] : null);
  const encoding = kwargs && typeof kwargs.encoding === 'string' ? kwargs.encoding : null;
  const errors = kwargs && typeof kwargs.errors === 'string' ? kwargs.errors : null;
  const st = V.vfsState(ctx);
  const stdinMode = files === null || files.length === 0 || (files.length === 1 && files[0] === '-');
  const isDash = files === null || !!(files && files.length === 1 && files[0] === '-');
  const d = {
    st, files: stdinMode ? [] : files.map((f) => typeof f === 'string' ? f : V.pathToStr(ctx, f, 'fileinput')),
    binary: mode.includes('b'), encoding: encoding || 'utf-8', errors: errors || 'strict', openhook,
    lines: [], meta: [], fileStarts: [], syncPos: 0, lineNo: 0, curFileName: null, curFileLineNo: 0,
    started: false, closedFlag: false, curFd: null, curFdFileIdx: -1, stdinMode, isDash,
  };
  if (!stdinMode) materialize(ctx, d);
  const val = ctx.native('fileinput.FileInput', d);
  val.__iter = d.lines; val.kind = 'FileInput'; val.pos = 0;
  return val;
}
const fileInputDef = {
  typeName: 'FileInput',
  construct: (ctx, args, kwargs) => makeInstance(ctx, args, kwargs),
  methods: {
    readline: (ctx, self) => fiReadline(ctx, self),
    __next__: (ctx, self) => {
      const v = fiReadline(ctx, self);
      const empty = typeof v === 'string' ? v === '' : v.__bytes.length === 0;
      if (empty) { ctx.err('StopIteration', '', ''); return NONE; }
      return v;
    },
    nextfile: (ctx, self) => {
      const d = self.data;
      syncState(d, self);
      closeFd(d);
      if (self.pos > 0 && self.pos < d.lines.length) {
        const curIdx = d.meta[self.pos - 1].fileIdx;
        const nextStart = curIdx + 1 < d.fileStarts.length ? d.fileStarts[curIdx + 1] : d.lines.length;
        self.pos = nextStart; d.syncPos = nextStart;
      } else if (self.pos > 0 && self.pos >= d.lines.length) {
        d.syncPos = self.pos;
      }
      return NONE;
    },
    close: (ctx, self) => {
      const d = self.data;
      syncState(d, self);
      closeFd(d);
      d.closedFlag = true;
      self.__iter.length = self.pos; // 以後の反復を止める（実物は読み切り後と同じく空を返す）
      return NONE;
    },
    filename: (ctx, self) => { syncState(self.data, self); return self.data.curFileName === null ? NONE : self.data.curFileName; },
    filelineno: (ctx, self) => { syncState(self.data, self); return I(self.data.curFileLineNo); },
    lineno: (ctx, self) => { syncState(self.data, self); return I(self.data.lineNo); },
    isfirstline: (ctx, self) => { syncState(self.data, self); return BOOL(self.data.curFileLineNo === 1); },
    isstdin: (ctx, self) => { const d = self.data; return BOOL(d.stdinMode && d.isDash && d.started); },
    fileno: (ctx, self) => {
      const d = self.data;
      syncState(d, self);
      if (d.stdinMode || d.closedFlag || self.pos === 0 || self.pos >= d.lines.length) return I(-1);
      const fileIdx = d.meta[self.pos - 1].fileIdx;
      if (d.curFdFileIdx !== fileIdx) {
        closeFd(d);
        const fd = V.openPath(ctx, d.st, d.files[fileIdx], V.O_RDONLY, 0, null);
        d.curFd = fd; d.curFdFileIdx = fileIdx;
      }
      return I(d.curFd);
    },
    __enter__: (ctx, self) => self,
    __exit__: (ctx, self) => { fileInputDef.methods.close(ctx, self); return BOOL(false); },
  },
  iter: (ctx, self) => {
    const rest = self.data.lines.slice(self.pos);
    self.pos = self.data.lines.length;
    syncState(self.data, self);
    return rest;
  },
  truthy: () => true,
};
const hookEncodedDef = {
  typeName: 'hook_encoded',
  construct: (ctx, args) => ctx.native('fileinput._hook_encoded', { encoding: typeof args[0] === 'string' ? args[0] : 'utf-8', errors: args.length >= 2 && typeof args[1] === 'string' ? args[1] : 'strict' }),
  call: (ctx, self, args) => {
    const st = V.vfsState(ctx);
    const name = V.pathToStr(ctx, args[0], 'hook_encoded');
    const fd = V.openPath(ctx, st, name, V.O_RDONLY, 0, null);
    const e = V.getFd(ctx, st, fd);
    return V.makeFileValue(ctx, '_io.TextIOWrapper', { st, entry: e, fd, binary: false, modeStr: 'r', acc: 'r', append: false, nameVal: name, closefd: true, encoding: self.data.encoding, errors: self.data.errors });
  },
  truthy: () => true,
};
registerStdlibClass('fileinput._hook_encoded', hookEncodedDef);

/* モジュールレベルの大域インスタンス。CPython 3.12 実測の状態遷移：
   初期状態では遅延生成した既定インスタンスが使え、input() 後はその
   インスタンス、close() 後は RuntimeError("no active input()")。 */
function moduleState(ctx) {
  const run = ctx.run;
  if (!run.e10fiModule) run.e10fiModule = { mode: 'initial', inst: null };
  return run.e10fiModule;
}
function moduleInstance(ctx) {
  const ms = moduleState(ctx);
  if (ms.mode === 'closed') { ctx.err('RuntimeError', 'no active input()', ''); return NONE; }
  if (!ms.inst) ms.inst = makeInstance(ctx, [], {});
  return ms.inst;
}
function delegate(name) {
  return (ctx, args, kwargs) => fileInputDef.methods[name](ctx, moduleInstance(ctx), args, kwargs);
}
registerStdlibModule('fileinput', {
  functions: {
    input: (ctx, args, kwargs) => {
      const inst = makeInstance(ctx, args, kwargs);
      const ms = moduleState(ctx);
      ms.mode = 'active'; ms.inst = inst;
      return inst;
    },
    close: (ctx) => {
      const ms = moduleState(ctx);
      if (ms.mode === 'active' && ms.inst) fileInputDef.methods.close(ctx, ms.inst);
      if (ms.mode === 'active') { ms.mode = 'closed'; ms.inst = null; }
      return NONE;
    },
    nextfile: delegate('nextfile'),
    filename: delegate('filename'),
    filelineno: delegate('filelineno'),
    lineno: delegate('lineno'),
    isfirstline: delegate('isfirstline'),
    isstdin: delegate('isstdin'),
    fileno: delegate('fileno'),
    hook_encoded: (ctx, args) => ctx.native('fileinput._hook_encoded', { encoding: typeof args[0] === 'string' ? args[0] : 'utf-8', errors: args.length >= 2 && typeof args[1] === 'string' ? args[1] : 'strict' }),
    hook_compressed: unsupportedFn('fileinput.hook_compressed()', 'gzip／bz2 の展開読み取りと連携するため'),
  },
  classes: { FileInput: fileInputDef },
});
